import asyncio
import hashlib
import json
import math
from typing import List, Optional, Protocol
from app.services.chat.reference.rag_cache import RagCache


class Embedder(Protocol):
    dimension: int

    async def embed(self, texts: List[str]) -> List[List[float]]: ...
    async def embed_one(self, text: str) -> List[float]: ...


class SentenceTransformerEmbedder:
    """Lazy-loaded sentence-transformers model; Redis-caches vectors per (model, text)."""

    def __init__(self, model_name: str, dimension: int, cache: Optional[RagCache] = None):
        self.model_name = model_name
        self.dimension = dimension
        self._model = None
        self._cache = cache

    def _ensure_model(self):
        if self._model is None:
            from sentence_transformers import SentenceTransformer
            self._model = SentenceTransformer(self.model_name)
        return self._model

    def _cache_key(self, text: str) -> str:
        return "embed:" + hashlib.sha256(f"{self.model_name}:{text}".encode()).hexdigest()

    async def embed(self, texts: List[str]) -> List[List[float]]:
        results: List[Optional[List[float]]] = [None] * len(texts)
        to_compute, to_compute_idx = [], []

        for i, text in enumerate(texts):
            cached = await self._cache.get(self._cache_key(text)) if self._cache else None
            if cached:
                results[i] = json.loads(cached)
            else:
                to_compute.append(text)
                to_compute_idx.append(i)

        if to_compute:
            model = self._ensure_model()
            vectors = await asyncio.to_thread(model.encode, to_compute, normalize_embeddings=True)
            for idx, vec in zip(to_compute_idx, vectors):
                vec_list = vec.tolist()
                results[idx] = vec_list
                if self._cache:
                    await self._cache.set(self._cache_key(texts[idx]), json.dumps(vec_list), expire=86400)

        return results  # type: ignore[return-value]

    async def embed_one(self, text: str) -> List[float]:
        return (await self.embed([text]))[0]


class HashEmbedder:
    """Deterministic, zero-dependency embedder for fast local verification —
    not semantically meaningful, just stable and cheap."""

    def __init__(self, dimension: int = 384):
        self.dimension = dimension

    def _vector(self, text: str) -> List[float]:
        vec = [0.0] * self.dimension
        for token in text.lower().split():
            h = int(hashlib.sha256(token.encode()).hexdigest(), 16)
            vec[h % self.dimension] += 1.0
        norm = math.sqrt(sum(v * v for v in vec)) or 1.0
        return [v / norm for v in vec]

    async def embed(self, texts: List[str]) -> List[List[float]]:
        return [self._vector(t) for t in texts]

    async def embed_one(self, text: str) -> List[float]:
        return self._vector(text)


def get_embedder(settings, cache: Optional[RagCache] = None) -> Embedder:
    if settings.EMBEDDING_PROVIDER == "hash":
        return HashEmbedder(dimension=settings.EMBEDDING_DIM)
    return SentenceTransformerEmbedder(settings.EMBEDDING_MODEL, settings.EMBEDDING_DIM, cache=cache)
