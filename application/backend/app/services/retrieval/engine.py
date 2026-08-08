import asyncio
import logging
import math
import re
from typing import List, Optional
from app.services.llm.providers import LLMMessage
from app.services.llm.router import ResilientLLMRouter
from app.services.retrieval.embeddings import Embedder
from app.services.retrieval.stores import Chunk, QdrantVectorStore

logger = logging.getLogger(__name__)


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[a-z0-9]+", text.lower())


def _bm25_scores(query_tokens: List[str], documents: List[List[str]], k1: float = 1.5, b: float = 0.75) -> List[float]:
    """Classic Okapi BM25 over an in-process candidate set (no external sparse index)."""
    n_docs = len(documents)
    if n_docs == 0:
        return []

    avg_len = sum(len(d) for d in documents) / n_docs
    df: dict = {}
    for doc in documents:
        for term in set(doc):
            df[term] = df.get(term, 0) + 1

    scores = [0.0] * n_docs
    for term in set(query_tokens):
        doc_freq = df.get(term, 0)
        if doc_freq == 0:
            continue
        idf = math.log(1 + (n_docs - doc_freq + 0.5) / (doc_freq + 0.5))
        for i, doc in enumerate(documents):
            tf = doc.count(term)
            if tf == 0:
                continue
            doc_len = len(doc)
            denom = tf + k1 * (1 - b + b * doc_len / avg_len)
            scores[i] += idf * (tf * (k1 + 1)) / denom

    return scores


class RetrievalPipeline:
    """Hybrid RAG: rewrite -> expand -> dense (Qdrant) + sparse (BM25) fusion ->
    optional cross-encoder rerank -> lexical compression."""

    def __init__(
        self,
        embedder: Embedder,
        store: QdrantVectorStore,
        llm: Optional[ResilientLLMRouter] = None,
        *,
        rerank_model: Optional[str] = None,
    ):
        self.embedder = embedder
        self.store = store
        self.llm = llm
        self.rerank_model = rerank_model
        self._cross_encoder = None

    async def rewrite(self, query: str, history: Optional[List[str]] = None) -> str:
        if not history or not self.llm:
            return query
        result = await self.llm.generate([
            LLMMessage(role="system", content="Rewrite the follow-up question as a standalone question, using the conversation history for context. Reply with only the rewritten question."),
            LLMMessage(role="user", content=f"History:\n{chr(10).join(history[-4:])}\n\nFollow-up: {query}"),
        ], temperature=0.0, max_tokens=100)
        return result.text.strip() or query

    async def expand(self, query: str) -> List[str]:
        if not self.llm:
            return [query]
        try:
            result = await self.llm.generate([
                LLMMessage(role="system", content="Generate up to 3 alternative phrasings of the user's travel question, one per line, no numbering."),
                LLMMessage(role="user", content=query),
            ], temperature=0.7, max_tokens=150)
            variants = [line.strip() for line in result.text.splitlines() if line.strip()]
            return list(dict.fromkeys([query, *variants]))[:4]
        except Exception as e:
            logger.warning(f"Query expansion failed, falling back to original query: {e}")
            return [query]

    async def retrieve(
        self,
        query: str,
        *,
        metadata_filter: Optional[dict] = None,
        history: Optional[List[str]] = None,
        limit: Optional[int] = None,
    ) -> List[Chunk]:
        from app.core.config import settings
        limit = limit or settings.RETRIEVAL_TOP_K

        standalone_query = await self.rewrite(query, history)
        variants = await self.expand(standalone_query)

        dense_scores: dict = {}
        rrank_scores: dict = {}
        chunk_by_id: dict = {}

        for variant in variants:
            vector = await self.embedder.embed_one(variant)
            results = await self.store.search(vector, limit=limit * 4, metadata_filter=metadata_filter)
            for rank, chunk in enumerate(results):
                chunk_by_id[chunk.id] = chunk
                dense_scores[chunk.id] = max(dense_scores.get(chunk.id, 0.0), chunk.score)
                rrank_scores[chunk.id] = max(rrank_scores.get(chunk.id, 0.0), 1.0 / (rank + 1))

        if not chunk_by_id:
            return []

        candidate_ids = list(chunk_by_id.keys())
        documents = [_tokenize(chunk_by_id[cid].text) for cid in candidate_ids]
        bm25_raw = _bm25_scores(_tokenize(standalone_query), documents)
        max_bm25 = max(bm25_raw) if bm25_raw and max(bm25_raw) > 0 else 1.0
        sparse_scores = {cid: score / max_bm25 for cid, score in zip(candidate_ids, bm25_raw)}

        fused: List[Chunk] = []
        for cid in candidate_ids:
            score = 0.55 * dense_scores.get(cid, 0.0) + 0.3 * sparse_scores.get(cid, 0.0) + 0.15 * rrank_scores.get(cid, 0.0)
            chunk = chunk_by_id[cid]
            chunk.score = score
            fused.append(chunk)

        fused.sort(key=lambda c: c.score, reverse=True)
        candidates = fused[: limit * 2]

        reranked = await self._rerank(standalone_query, candidates) if self.rerank_model else candidates
        top = reranked[:limit]

        return [self._compress(c, standalone_query) for c in top]

    async def _rerank(self, query: str, chunks: List[Chunk]) -> List[Chunk]:
        try:
            if self._cross_encoder is None:
                from sentence_transformers import CrossEncoder
                self._cross_encoder = CrossEncoder(self.rerank_model)
            pairs = [(query, c.text) for c in chunks]
            scores = await asyncio.to_thread(self._cross_encoder.predict, pairs)
            for chunk, score in zip(chunks, scores):
                chunk.score = float(score)
            chunks.sort(key=lambda c: c.score, reverse=True)
            return chunks
        except Exception as e:
            logger.warning(f"Rerank unavailable, falling back to fused-score order: {e}")
            return chunks

    def _compress(self, chunk: Chunk, query: str, max_chars: int = 1400) -> Chunk:
        if len(chunk.text) <= max_chars:
            return chunk
        query_terms = set(_tokenize(query))
        sentences = re.split(r"(?<=[.!?])\s+", chunk.text)
        scored = sorted(sentences, key=lambda s: -len(query_terms & set(_tokenize(s))))
        compressed = ""
        for s in scored:
            if len(compressed) + len(s) > max_chars:
                break
            compressed += " " + s
        chunk.text = compressed.strip() or chunk.text[:max_chars]
        return chunk
