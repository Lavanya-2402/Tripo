import hashlib
import json
import logging
from dataclasses import dataclass, field
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import Settings, settings as default_settings
from app.repositories.rag.cag_context_repository import CAGContextRepository
from app.schemas.rag.chat import Citation
from app.services.llm.providers import LLMMessage
from app.services.llm.router import ResilientLLMRouter
from app.services.chat.reference.rag_cache import RagCache, rag_cache as default_rag_cache
from app.services.retrieval.embeddings import Embedder

logger = logging.getLogger(__name__)


@dataclass
class AnswerPayload:
    """Session-agnostic answer content — the caller (orchestrator) always attaches
    the current session_id itself, so a cached answer from a different session
    never leaks a stale session_id."""
    answer: str
    citations: List[Citation] = field(default_factory=list)
    generation_path: str = "rag"
    confidence: float = 0.0


def _cosine(a: List[float], b: List[float]) -> float:
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = sum(x * x for x in a) ** 0.5
    norm_b = sum(y * y for y in b) ** 0.5
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


class CAGService:
    """Cache-augmented generation: (a) pre-warmed knowledge packs that bypass the
    full agent graph for common travel FAQs, (b) a layered exact+semantic answer
    cache in front of everything, scoped per-user and invalidated via a knowledge
    revision counter bumped on every pack change."""

    def __init__(
        self,
        db: AsyncSession,
        cache: Optional[RagCache] = None,
        embedder: Optional[Embedder] = None,
        llm: Optional[ResilientLLMRouter] = None,
        settings: Optional[Settings] = None,
    ):
        self.db = db
        self.cache = cache or default_rag_cache
        self.embedder = embedder
        self.llm = llm
        self.settings = settings or default_settings
        self.repo = CAGContextRepository(db)

    async def warm(self, *, name: str, title: str, content: str, questions: List[str], metadata: Optional[dict] = None, activate: bool = True):
        existing = await self.repo.get_by_name(name)
        if existing:
            existing.title = title
            existing.content = content[: self.settings.CAG_MAX_CONTEXT_CHARS]
            existing.questions = questions
            existing.context_metadata = metadata or {}
            existing.is_active = activate
            existing.version += 1
            pack = existing
        else:
            pack = await self.repo.create({
                "name": name, "title": title, "content": content[: self.settings.CAG_MAX_CONTEXT_CHARS],
                "questions": questions, "context_metadata": metadata or {}, "is_active": activate,
            })
        await self.db.commit()
        await self._bump_knowledge_revision()
        return pack

    async def _active_packs(self):
        return await self.repo.list_active()

    async def _bump_knowledge_revision(self):
        await self.cache.incr("cag:knowledge_revision")

    async def _knowledge_revision(self) -> str:
        return await self.cache.get("cag:knowledge_revision") or "0"

    def _scope(self, user_id: str, metadata_filter: Optional[dict]) -> str:
        payload = json.dumps({"user_id": user_id, "filter": metadata_filter or {}}, sort_keys=True)
        return hashlib.sha256(payload.encode()).hexdigest()[:16]

    async def lookup_response(self, query: str, user_id: str, metadata_filter: Optional[dict] = None) -> Optional[AnswerPayload]:
        revision = await self._knowledge_revision()
        scope = self._scope(user_id, metadata_filter)

        exact_key = f"cag:exact:{revision}:{scope}:{query.strip().lower()}"
        cached = await self.cache.get(exact_key)
        if cached:
            data = json.loads(cached)
            data["generation_path"] = "exact_cache"
            return AnswerPayload(**data)

        semantic_key = f"cag:semantic:{revision}:{scope}"
        manifest_raw = await self.cache.get(semantic_key)
        if manifest_raw:
            manifest = json.loads(manifest_raw)
            query_vector = await self.embedder.embed_one(query)
            for entry in manifest:
                score = _cosine(query_vector, entry["vector"])
                if score >= self.settings.SEMANTIC_CACHE_THRESHOLD:
                    data = dict(entry["payload"])
                    data["generation_path"] = "semantic_cache"
                    return AnswerPayload(**data)

        return None

    async def remember_response(self, query: str, payload: AnswerPayload, user_id: str, metadata_filter: Optional[dict] = None):
        revision = await self._knowledge_revision()
        scope = self._scope(user_id, metadata_filter)
        payload_dict = {
            "answer": payload.answer,
            "citations": [c.model_dump() for c in payload.citations],
            "generation_path": payload.generation_path,
            "confidence": payload.confidence,
        }

        exact_key = f"cag:exact:{revision}:{scope}:{query.strip().lower()}"
        await self.cache.set(exact_key, json.dumps(payload_dict), expire=self.settings.RAG_CACHE_TTL_SECONDS)

        semantic_key = f"cag:semantic:{revision}:{scope}"
        manifest_raw = await self.cache.get(semantic_key)
        manifest = json.loads(manifest_raw) if manifest_raw else []
        query_vector = await self.embedder.embed_one(query)
        manifest.append({"query": query, "vector": query_vector, "payload": payload_dict})
        manifest = manifest[-self.settings.CAG_MAX_SEMANTIC_ENTRIES:]
        await self.cache.set(semantic_key, json.dumps(manifest), expire=self.settings.RAG_CACHE_TTL_SECONDS)

    async def answer(self, query: str) -> Optional[AnswerPayload]:
        """Matches the query against warmed knowledge packs; if a pack scores above
        the threshold, answers directly from it without touching full RAG/agents."""
        packs = await self._active_packs()
        if not packs:
            return None

        query_vector = await self.embedder.embed_one(query)
        best_pack, best_score = None, 0.0
        for pack in packs:
            search_text = f"{pack.name} {pack.title} {' '.join(pack.questions)} {pack.content}"
            pack_vector = await self.embedder.embed_one(search_text)
            score = _cosine(query_vector, pack_vector)
            if score > best_score:
                best_pack, best_score = pack, score

        if not best_pack or best_score < self.settings.CAG_MATCH_THRESHOLD:
            return None

        if self.llm is None:
            return None

        result = await self.llm.generate([
            LLMMessage(role="system", content="Answer the user's travel question using ONLY the context below. Be concise and factual."),
            LLMMessage(role="user", content=f"Context ({best_pack.title}):\n{best_pack.content}\n\nQuestion: {query}"),
        ], temperature=0.2, max_tokens=400)

        if not result.text:
            return None

        return AnswerPayload(
            answer=result.text,
            citations=[Citation(source_id=f"cag:{best_pack.name}:v{best_pack.version}", title=best_pack.title)],
            generation_path="cag",
            confidence=best_score,
        )
