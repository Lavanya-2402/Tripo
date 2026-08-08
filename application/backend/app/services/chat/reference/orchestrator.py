import logging
from typing import List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.controllers.itinerary_controller import ItineraryController
from app.core.config import settings
from app.core.exceptions import TripoException
from app.schemas.rag.chat import ChatResponse
from app.services.chat.reference.agents.intents import detect_confirmation
from app.services.chat.reference.agents.specialists import (
    AccommodationAgent, ActivityAgent, BookingAgent, ReviewsAgent, TravelAgent, UserProfileAgent, WeatherAgent,
)
from app.services.chat.reference.agents.tools import PluginRegistry, ToolContext
from app.services.chat.reference.cag_service import AnswerPayload, CAGService
from app.services.chat.reference.memory_service import ConversationMemoryService
from app.services.chat.reference.services_bundle import RagServices
from app.services.chat.reference.workflows import build_agent_graph

logger = logging.getLogger(__name__)


class AgentOrchestrator:
    """Master agent — composition root for one chat turn: loads memory, checks
    the CAG fast path, else drives the LangGraph of specialists, then persists
    the turn and the cache entry. Everywhere this used to call Tripo's own HTTP
    API via tripo_client, it now calls the same controllers directly, in-process,
    scoped to this request's db session and user_id."""

    def __init__(self, db: AsyncSession, services: RagServices, user_id: UUID):
        self.db = db
        self.services = services
        self.user_id = user_id
        self.memory = ConversationMemoryService(db, services.cache, settings)
        self.cag = CAGService(db, services.cache, services.embedder, services.llm_router, settings)
        self.itinerary_controller = ItineraryController(db)

    async def run(self, message: str, session_id: Optional[UUID]) -> ChatResponse:
        session = await self.memory.get_or_create_session(self.user_id, session_id)
        history = await self.memory.get_history(session.id)

        pending_key = f"pending_booking:{session.id}"
        pending_booking_id = await self.services.cache.get(pending_key)
        # A pending confirmation must always go through the real tool call — never
        # short-circuited by a CAG cache hit on a generic short reply like "yes".
        force_full_graph = bool(pending_booking_id) and detect_confirmation(message)

        payload: Optional[AnswerPayload] = None
        if not force_full_graph:
            payload = await self.cag.lookup_response(message, str(self.user_id))
            if payload is None:
                payload = await self.cag.answer(message)

        if payload is None:
            payload = await self._run_agent_graph(message, history, session.id, pending_key, pending_booking_id, force_full_graph)

        if not force_full_graph:
            await self.cag.remember_response(message, payload, str(self.user_id))

        await self.memory.append_turn(
            session.id,
            user_message=message,
            assistant_message=payload.answer,
            citations=payload.citations,
            generation_path=payload.generation_path,
        )

        return ChatResponse(
            session_id=session.id,
            answer=payload.answer,
            citations=payload.citations,
            generation_path=payload.generation_path,
            confidence=payload.confidence,
        )

    async def _run_agent_graph(
        self,
        message: str,
        history: List[str],
        session_id: UUID,
        pending_key: str,
        pending_booking_id: Optional[str],
        is_confirmation: bool,
    ) -> AnswerPayload:
        profile = await UserProfileAgent(self.db, self.user_id).run()

        itinerary = None
        try:
            itineraries = await self.itinerary_controller.list_itineraries(self.user_id)
            itinerary = itineraries[0].model_dump(mode="json") if itineraries else None
        except TripoException as e:
            logger.warning(f"Orchestrator: could not fetch itineraries: {e}")

        tool_context = ToolContext(
            user_id=str(self.user_id),
            confirmed_actions=frozenset({"confirm_booking"}) if is_confirmation else frozenset(),
        )

        booking_agent = BookingAgent(self.db, self.user_id)
        tool_registry = PluginRegistry()
        tool_registry.register("create_booking_draft", booking_agent.create_draft, mutation=False)
        tool_registry.register("confirm_booking", booking_agent.confirm, mutation=True, needs_context=True)

        graph = build_agent_graph(
            weather_agent=WeatherAgent(self.db),
            travel_agent=TravelAgent(self.db),
            accommodation_agent=AccommodationAgent(self.db),
            activity_agent=ActivityAgent(self.db),
            reviews_agent=ReviewsAgent(self.services.retrieval),
            booking_agent=booking_agent,
            llm=self.services.llm_router,
            tool_registry=tool_registry,
            tool_context=tool_context,
            pending_booking_id=pending_booking_id,
        )

        result = await graph.ainvoke({
            "query": message, "history": history, "profile": profile, "itinerary": itinerary,
        })

        await self._update_pending_booking(pending_key, result, is_confirmation)

        return AnswerPayload(
            answer=result.get("answer", ""),
            citations=result.get("citations", []),
            generation_path="rag",
            confidence=result.get("confidence", 0.0),
        )

    async def _update_pending_booking(self, pending_key: str, result: dict, was_confirming: bool) -> None:
        for tr in result.get("tool_results", []):
            if tr["action"] == "create_booking_draft" and tr.get("success"):
                booking_id = (tr.get("result") or {}).get("id")
                if booking_id:
                    await self.services.cache.set(pending_key, str(booking_id), expire=settings.RAG_CACHE_TTL_SECONDS)
            elif tr["action"] == "confirm_booking" and tr.get("success") and was_confirming:
                await self.services.cache.delete(pending_key)
