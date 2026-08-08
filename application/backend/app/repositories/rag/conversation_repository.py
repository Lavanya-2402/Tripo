from typing import List, Optional
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.rag.conversation import ConversationSession, ConversationMessage
from app.repositories.base_repository import BaseRepository


class ConversationSessionRepository(BaseRepository[ConversationSession]):
    def __init__(self, db: AsyncSession):
        super().__init__(ConversationSession, db)

    async def get_by_id_and_user(self, session_id: UUID, user_id: UUID) -> Optional[ConversationSession]:
        stmt = select(ConversationSession).where(
            ConversationSession.id == session_id, ConversationSession.user_id == user_id
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def list_by_user(self, user_id: UUID) -> List[ConversationSession]:
        stmt = (
            select(ConversationSession)
            .where(ConversationSession.user_id == user_id)
            .order_by(ConversationSession.updated_at.desc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())


class ConversationMessageRepository(BaseRepository[ConversationMessage]):
    def __init__(self, db: AsyncSession):
        super().__init__(ConversationMessage, db)

    async def list_recent(self, session_id: UUID, limit: int) -> List[ConversationMessage]:
        stmt = (
            select(ConversationMessage)
            .where(ConversationMessage.session_id == session_id)
            .order_by(ConversationMessage.created_at.desc())
            .limit(limit)
        )
        result = await self.db.execute(stmt)
        return list(reversed(result.scalars().all()))

    async def list_by_session(self, session_id: UUID) -> List[ConversationMessage]:
        stmt = (
            select(ConversationMessage)
            .where(ConversationMessage.session_id == session_id)
            .order_by(ConversationMessage.created_at.asc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())
