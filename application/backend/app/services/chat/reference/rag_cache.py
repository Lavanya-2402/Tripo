from app.services.cache.redis_service import redis_service


def rag_key(key: str) -> str:
    return f"rag:{key}"


class RagCache:
    """Thin wrapper around the shared redis_service connection, namespacing every
    key under 'rag:' so RAG's cache entries never collide with Tripo's own
    travel:* keys, while still using a single Redis connection."""

    async def get(self, key: str):
        return await redis_service.get(rag_key(key))

    async def set(self, key: str, value: str, expire: int = 3600):
        await redis_service.set(rag_key(key), value, expire=expire)

    async def delete(self, key: str):
        await redis_service.delete(rag_key(key))

    async def incr(self, key: str) -> int:
        return await redis_service.incr(rag_key(key))


rag_cache = RagCache()
