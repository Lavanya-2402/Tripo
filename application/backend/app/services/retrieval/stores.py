import logging
from dataclasses import dataclass, field
from typing import List, Optional

logger = logging.getLogger(__name__)


@dataclass
class Chunk:
    id: str
    text: str
    metadata: dict = field(default_factory=dict)
    score: float = 0.0


class QdrantVectorStore:
    """Embedded local Qdrant by default (no server process needed); pass a url to
    use a real Qdrant server instead. The qdrant-client import is lazy so the app
    boots without it installed if retrieval isn't exercised."""

    def __init__(self, collection: str, dimension: int, path: Optional[str] = None, url: Optional[str] = None):
        self.collection = collection
        self.dimension = dimension
        self._path = path
        self._url = url
        self._client = None

    def _ensure_client(self):
        if self._client is None:
            from qdrant_client import AsyncQdrantClient
            if self._url:
                self._client = AsyncQdrantClient(url=self._url)
            else:
                self._client = AsyncQdrantClient(path=self._path)
        return self._client

    async def ensure_collection(self):
        from qdrant_client.models import Distance, VectorParams
        client = self._ensure_client()
        collections = await client.get_collections()
        names = [c.name for c in collections.collections]
        if self.collection not in names:
            await client.create_collection(
                collection_name=self.collection,
                vectors_config=VectorParams(size=self.dimension, distance=Distance.COSINE),
            )

    async def count(self) -> int:
        client = self._ensure_client()
        await self.ensure_collection()
        result = await client.count(collection_name=self.collection)
        return result.count

    async def add(self, chunks: List[dict], vectors: List[List[float]]):
        from qdrant_client.models import PointStruct
        client = self._ensure_client()
        await self.ensure_collection()
        points = [
            PointStruct(id=c["id"], vector=v, payload={"text": c["text"], **c.get("metadata", {})})
            for c, v in zip(chunks, vectors)
        ]
        await client.upsert(collection_name=self.collection, points=points)

    def _build_filter(self, metadata_filter: Optional[dict]):
        if not metadata_filter:
            return None
        from qdrant_client.models import Filter, FieldCondition, MatchValue
        return Filter(must=[FieldCondition(key=k, match=MatchValue(value=v)) for k, v in metadata_filter.items()])

    async def search(self, vector: List[float], limit: int, metadata_filter: Optional[dict] = None) -> List[Chunk]:
        client = self._ensure_client()
        await self.ensure_collection()
        response = await client.query_points(
            collection_name=self.collection,
            query=vector,
            limit=limit,
            query_filter=self._build_filter(metadata_filter),
        )
        chunks = []
        for point in response.points:
            payload = dict(point.payload or {})
            text = payload.pop("text", "")
            chunks.append(Chunk(id=str(point.id), text=text, metadata=payload, score=point.score))
        return chunks

    async def all_chunks(self, metadata_filter: Optional[dict] = None, limit: int = 5000) -> List[Chunk]:
        client = self._ensure_client()
        await self.ensure_collection()
        points, _ = await client.scroll(
            collection_name=self.collection,
            scroll_filter=self._build_filter(metadata_filter),
            limit=limit,
            with_vectors=False,
        )
        chunks = []
        for point in points:
            payload = dict(point.payload or {})
            text = payload.pop("text", "")
            chunks.append(Chunk(id=str(point.id), text=text, metadata=payload))
        return chunks

    async def health(self) -> bool:
        try:
            client = self._ensure_client()
            await client.get_collections()
            return True
        except Exception as e:
            logger.warning(f"Qdrant health check failed: {e}")
            return False
