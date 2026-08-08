import logging
from datetime import date
from typing import List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.controllers.booking_controller import BookingController
from app.controllers.travel_profile_controller import TravelProfileController
from app.controllers.travel_search_controller import TravelSearchController
from app.core.exceptions import TripoException
from app.schemas.travel.booking import BookingDraftRequest
from app.services.chat.reference.agents.tools import ToolContext
from app.services.retrieval.engine import RetrievalPipeline
from app.services.retrieval.stores import Chunk

logger = logging.getLogger(__name__)


class UserProfileAgent:
    """Personalization context — fetched fresh via the traveler-profile controller
    each turn, never cached redundantly here."""

    def __init__(self, db: AsyncSession, user_id: UUID):
        self.controller = TravelProfileController(db)
        self.user_id = user_id

    async def run(self) -> Optional[dict]:
        try:
            profile = await self.controller.get_or_create_profile(self.user_id)
            return profile.model_dump(mode="json")
        except TripoException as e:
            logger.warning(f"UserProfileAgent: could not fetch profile: {e}")
            return None


class WeatherAgent:
    def __init__(self, db: AsyncSession):
        self.controller = TravelSearchController(db)

    async def run(self, location: str, start_date: date, end_date: date) -> List[dict]:
        try:
            results = await self.controller.get_weather(location, start_date, end_date)
            return [r.model_dump(mode="json") for r in results]
        except TripoException as e:
            logger.warning(f"WeatherAgent: could not fetch weather for {location}: {e}")
            return []


class TravelAgent:
    """Flights — wraps Tripo's flight search (Amadeus if configured, else synthetic)."""

    def __init__(self, db: AsyncSession):
        self.controller = TravelSearchController(db)

    async def run(self, destination: str, departure_date: date, origin: Optional[str] = None, max_price: Optional[float] = None) -> List[dict]:
        try:
            results = await self.controller.search_flights(destination, departure_date, origin, max_price)
            return [r.model_dump(mode="json") for r in results]
        except TripoException as e:
            logger.warning(f"TravelAgent: could not search flights to {destination}: {e}")
            return []


class AccommodationAgent:
    def __init__(self, db: AsyncSession):
        self.controller = TravelSearchController(db)

    async def run(self, city: str, max_price_per_night: Optional[float] = None) -> List[dict]:
        try:
            results = await self.controller.search_hotels(city, max_price_per_night)
            return [r.model_dump(mode="json") for r in results]
        except TripoException as e:
            logger.warning(f"AccommodationAgent: could not search hotels in {city}: {e}")
            return []


class ActivityAgent:
    def __init__(self, db: AsyncSession):
        self.controller = TravelSearchController(db)

    async def run(self, city: str, radius_km: float = 5.0) -> List[dict]:
        try:
            results = await self.controller.search_activities(city, radius_km)
            return [r.model_dump(mode="json") for r in results]
        except TripoException as e:
            logger.warning(f"ActivityAgent: could not search activities in {city}: {e}")
            return []


class ReviewsAgent:
    """RAG specialist — hybrid dense+BM25 retrieval over synthetic destination
    guides/reviews indexed in Qdrant. Already in-process; unaffected by the merge."""

    def __init__(self, retrieval: RetrievalPipeline):
        self.retrieval = retrieval

    async def run(self, query: str, history: Optional[List[str]] = None) -> List[Chunk]:
        try:
            return await self.retrieval.retrieve(query, history=history)
        except Exception as e:
            logger.error(f"ReviewsAgent: retrieval failed: {e}")
            return []


class BookingAgent:
    """Drafts are freely creatable; confirm() is only ever called through
    invoke_tool() with a mutation=True registration, so it can never fire without
    the user having explicitly confirmed in this turn."""

    def __init__(self, db: AsyncSession, user_id: UUID):
        self.controller = BookingController(db)
        self.user_id = user_id

    async def create_draft(self, itinerary_item_id: str, provider: Optional[str] = None) -> dict:
        booking = await self.controller.create_draft(
            self.user_id, BookingDraftRequest(itinerary_item_id=itinerary_item_id, provider=provider)
        )
        return booking.model_dump(mode="json")

    async def confirm(self, booking_id: str, context: Optional[ToolContext] = None) -> dict:
        booking = await self.controller.confirm_booking(self.user_id, UUID(booking_id))
        return booking.model_dump(mode="json")
