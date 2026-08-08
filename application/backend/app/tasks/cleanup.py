import logging
from app.core.database import AsyncSessionLocal
from app.repositories.user.session_repository import SessionRepository

logger = logging.getLogger(__name__)

async def cleanup_expired_sessions() -> int:
    """Clean up expired sessions from database."""
    try:
        async with AsyncSessionLocal() as session:
            repo = SessionRepository(session)
            count = await repo.cleanup_expired()
            logger.info(f"🧹 Cleaned up {count} expired sessions")
            return count
    except Exception as e:
        logger.error(f"Failed to cleanup expired sessions: {e}")
        return 0
