from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID
from sqlalchemy import select, and_, delete
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user.session import UserSession
from app.repositories.base_repository import BaseRepository

class SessionRepository(BaseRepository[UserSession]):
    def __init__(self, db: AsyncSession):
        super().__init__(UserSession, db)

    async def get_by_refresh_token(self, token_hash: str) -> Optional[UserSession]:
        stmt = select(UserSession).where(UserSession.refresh_token_hash == token_hash)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_access_jti(self, jti: str) -> Optional[UserSession]:
        stmt = select(UserSession).where(UserSession.access_token_jti == jti)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_active_sessions(self, user_id: UUID, limit: int = 50) -> List[UserSession]:
        now = datetime.now(timezone.utc)
        stmt = (
            select(UserSession)
            .where(
                and_(
                    UserSession.user_id == user_id,
                    UserSession.revoked_at.is_(None),
                    UserSession.expires_at > now
                )
            )
            .order_by(UserSession.last_activity_at.desc())
            .limit(limit)
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def revoke_session(self, session_id: UUID, reason: str = "Revoked by user") -> bool:
        session = await self.get_by_id(session_id)
        if session and not session.revoked_at:
            session.revoke(reason)
            await self.db.flush()
            return True
        return False

    async def revoke_all_sessions(self, user_id: UUID, reason: str = "Logout all") -> int:
        sessions = await self.get_active_sessions(user_id)
        for s in sessions:
            s.revoke(reason)
        await self.db.flush()
        return len(sessions)

    async def cleanup_expired(self) -> int:
        now = datetime.now(timezone.utc)
        stmt = delete(UserSession).where(UserSession.expires_at < now)
        result = await self.db.execute(stmt)
        await self.db.commit()
        return result.rowcount
