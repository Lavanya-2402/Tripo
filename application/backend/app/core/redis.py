# app/core/redis.py
import json
import logging
from typing import List, Dict, Any, Optional
import redis.asyncio as redis
from app.core.config import settings

logger = logging.getLogger(__name__)

from app.services.cache.redis_service import redis_service

def get_redis_client() -> Optional[redis.Redis]:
    """
    Returns the global asynchronous Redis client managed by redis_service.
    """
    return redis_service.redis

async def close_redis():
    """Delegated to redis_service lifecycle."""
    pass

async def is_redis_available() -> bool:
    """Checks if Redis is reachable."""
    client = get_redis_client()
    if client is None:
        return False
    try:
        await client.ping()
        return True
    except Exception as e:
        logger.debug(f"Redis ping check failed: {e}")
        return False

# ─── Cache Management ─────────────────────────────────────────────────────────

def get_session_active_key(session_id: str) -> str:
    return f"chat:session:{session_id}:active"

async def cache_message(session_id: str, message: Dict[str, Any], ttl: int = 86400) -> bool:
    """
    Pushes a new message dict onto the active sliding window cache list.
    """
    client = get_redis_client()
    if client is None:
        return False
    try:
        key = get_session_active_key(session_id)
        # Push message as serialized JSON
        await client.rpush(key, json.dumps(message))
        # Keep TTL alive on updates
        await client.expire(key, ttl)
        return True
    except Exception as e:
        logger.warning(f"Failed to cache message in Redis: {e}")
        return False

async def get_active_window(session_id: str) -> Optional[List[Dict[str, Any]]]:
    """
    Retrieves all messages stored in the active sliding window cache.
    Returns None if Redis is unavailable or key is empty.
    """
    client = get_redis_client()
    if client is None:
        return None
    try:
        key = get_session_active_key(session_id)
        raw_list = await client.lrange(key, 0, -1)
        if not raw_list:
            return None
        return [json.loads(m) for m in raw_list]
    except Exception as e:
        logger.warning(f"Failed to retrieve active window from Redis: {e}")
        return None

async def trim_active_window(session_id: str, count: int) -> bool:
    """
    Trims the first `count` messages from the active window list (left side pop).
    """
    client = get_redis_client()
    if client is None:
        return False
    try:
        key = get_session_active_key(session_id)
        for _ in range(count):
            await client.lpop(key)
        return True
    except Exception as e:
        logger.warning(f"Failed to trim active window: {e}")
        return False

async def clear_active_session(session_id: str) -> bool:
    """
    Deletes the session cache key entirely.
    """
    client = get_redis_client()
    if client is None:
        return False
    try:
        key = get_session_active_key(session_id)
        await client.delete(key)
        return True
    except Exception as e:
        logger.warning(f"Failed to clear active session cache: {e}")
        return False
