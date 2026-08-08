import json
import logging
from typing import List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.config import Settings, settings as default_settings
from app.repositories.rag.conversation_repository import ConversationSessionRepository, ConversationMessageRepository
from app.schemas.rag.chat import Citation
from app.services.chat.reference.rag_cache import RagCache, rag_cache as default_rag_cache

logger = logging.getLogger(__name__)


class ConversationMemoryService:
    """Owns the RAG conversation tables. Persistent travel-preference context is
    never duplicated here — it always comes fresh from the traveler-profile
    controller each turn."""

    def __init__(self, db: AsyncSession, cache: Optional[RagCache] = None, settings: Optional[Settings] = None):
        self.db = db
        self.cache = cache or default_rag_cache
        self.settings = settings or default_settings
        self.session_repo = ConversationSessionRepository(db)
        self.message_repo = ConversationMessageRepository(db)

    async def get_or_create_session(self, user_id: UUID, session_id: Optional[UUID]):
        if session_id:
            session = await self.session_repo.get_by_id_and_user(session_id, user_id)
            if session:
                return session
        return await self.session_repo.create({"user_id": user_id})

    def _window_key(self, session_id: UUID) -> str:
        return f"conv:window:{session_id}"

    async def get_history(self, session_id: UUID) -> List[str]:
        cached = await self.cache.get(self._window_key(session_id))
        if cached:
            return json.loads(cached)

        messages = await self.message_repo.list_recent(session_id, self.settings.CONVERSATION_WINDOW_SIZE)
        history = [f"{m.role}: {m.content}" for m in messages]
        await self.cache.set(self._window_key(session_id), json.dumps(history), expire=self.settings.RAG_CACHE_TTL_SECONDS)
        return history

    async def append_turn(
        self,
        session_id: UUID,
        *,
        user_message: str,
        assistant_message: str,
        citations: List[Citation],
        generation_path: str,
    ) -> None:
        await self.message_repo.create({"session_id": session_id, "role": "user", "content": user_message})
        await self.message_repo.create({
            "session_id": session_id,
            "role": "assistant",
            "content": assistant_message,
            "citations": [c.model_dump() for c in citations],
            "generation_path": generation_path,
        })
        await self.db.commit()
        await self.cache.delete(self._window_key(session_id))
