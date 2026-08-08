import asyncio
import logging
import math
from datetime import time
from typing import List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.travel.itinerary_repository import ItineraryRepository
from app.repositories.travel.itinerary_item_repository import ItineraryItemRepository
from app.repositories.travel.traveler_profile_repository import TravelerProfileRepository
from app.services.travel.weather_service import weather_service
from app.services.travel.flights_service import flights_service
from app.services.travel.hotels_service import hotels_service
from app.services.travel.attractions_service import attractions_service
from app.services.llm.gemini_service import gemini_service, GeminiAgentError
from app.services.notifications.email_service import send_itinerary_ready_email
from app.schemas.travel.search import TravelSearchRequest
from app.schemas.travel.itinerary import ItineraryResponse, ItineraryUpdate
from app.core.exceptions import ItineraryNotFound

logger = logging.getLogger(__name__)

TIME_SLOTS = ["morning", "afternoon", "evening"]
PACE_ACTIVITIES_PER_DAY = {"RELAXED": 1, "MODERATE": 2, "PACKED": 3}


def _haversine_km(lat1, lon1, lat2, lon2) -> float:
    if None in (lat1, lon1, lat2, lon2):
        return 0.0
    r = 6371
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2) ** 2
    return r * 2 * math.asin(math.sqrt(a))


class ItineraryController:
    """MVC Controller assembling and managing day-by-day itineraries."""
    def __init__(
        self,
        db: AsyncSession = None,
        itinerary_repo: Optional[ItineraryRepository] = None,
        item_repo: Optional[ItineraryItemRepository] = None,
        profile_repo: Optional[TravelerProfileRepository] = None,
    ):
        self.db = db
        self.itinerary_repo = itinerary_repo or ItineraryRepository(db)
        self.item_repo = item_repo or ItineraryItemRepository(db)
        self.profile_repo = profile_repo or TravelerProfileRepository(db)

    def _notify_itinerary_ready(self, user_email: Optional[str], user_name: Optional[str], itinerary: ItineraryResponse):
        """Fire-and-forget: emails the traveler that their personalized itinerary is
        ready. Never blocks or fails the itinerary creation request."""
        if not user_email:
            return
        try:
            asyncio.create_task(send_itinerary_ready_email(user_email, user_name, itinerary))
        except Exception as e:
            logger.warning(f"Failed to schedule itinerary-ready email for {user_email}: {e}")

    async def create_itinerary(
        self,
        user_id: UUID,
        search: TravelSearchRequest,
        user_email: Optional[str] = None,
        user_name: Optional[str] = None,
    ) -> ItineraryResponse:
        profile = await self.profile_repo.get_by_user_id(user_id)
        daily_budget = search.budget_per_day_usd or (float(profile.daily_budget_usd) if profile else 200)
        interests = search.interests or (profile.interests if profile else [])
        pace = profile.pace if profile else "MODERATE"

        trip_days = (search.return_date - search.departure_date).days if search.return_date else 1
        trip_days = max(trip_days, 1)

        flights, hotels, weather, activities = await asyncio.gather(
            flights_service.search(destination=search.destination, departure_date=search.departure_date, origin=search.origin),
            hotels_service.search(
                city=search.destination,
                max_price_per_night=daily_budget * 0.6 if daily_budget else None,
                checkin=search.departure_date,
                checkout=search.return_date or search.departure_date,
            ),
            weather_service.get_forecast(
                location=search.destination,
                start_date=search.departure_date,
                end_date=search.return_date or search.departure_date,
            ),
            attractions_service.search(city=search.destination),
        )

        itinerary = await self.itinerary_repo.create({
            "user_id": user_id,
            "title": f"Trip to {search.destination}",
            "destination": search.destination,
            "origin": search.origin,
            "departure_date": search.departure_date,
            "return_date": search.return_date,
            "travelers": search.travelers,
            "total_budget_usd": daily_budget * trip_days,
            "status": "draft",
        })
        await self.db.flush()

        items_to_create = self._assemble_items(itinerary.id, search, flights, hotels, weather, activities, interests, pace, trip_days)
        for item_data in items_to_create:
            await self.item_repo.create(item_data)

        spent = sum(i["price_usd"] for i in items_to_create)
        reasoning = self._build_reasoning(items_to_create, trip_days, interests, daily_budget, weather)
        await self.itinerary_repo.update(itinerary.id, {"spent_usd": spent, "ai_reasoning": reasoning})
        await self.db.commit()

        response = await self.get_itinerary(user_id, itinerary.id)
        self._notify_itinerary_ready(user_email, user_name, response)
        return response

    async def create_itinerary_ai(
        self,
        user_id: UUID,
        search: TravelSearchRequest,
        user_email: Optional[str] = None,
        user_name: Optional[str] = None,
    ) -> ItineraryResponse:
        """AI-generated itinerary via the Gemini agent. Falls back to the rule-based path on any failure,
        so this endpoint always returns a usable itinerary even without a GEMINI_API_KEY configured."""
        profile = await self.profile_repo.get_by_user_id(user_id)
        daily_budget = search.budget_per_day_usd or (float(profile.daily_budget_usd) if profile else 200)
        interests = search.interests or (profile.interests if profile else [])
        pace = profile.pace if profile else "MODERATE"
        trip_days = (search.return_date - search.departure_date).days if search.return_date else 1
        trip_days = max(trip_days, 1)

        prompt = self._build_ai_prompt(search, daily_budget, interests, pace, trip_days)

        try:
            result = await gemini_service.generate_itinerary(prompt)
        except GeminiAgentError as e:
            logger.warning(f"AI itinerary generation failed, falling back to rule-based planner: {e}")
            return await self.create_itinerary(user_id, search, user_email=user_email, user_name=user_name)

        itinerary = await self.itinerary_repo.create({
            "user_id": user_id,
            "title": f"Trip to {search.destination}",
            "destination": search.destination,
            "origin": search.origin,
            "departure_date": search.departure_date,
            "return_date": search.return_date,
            "travelers": search.travelers,
            "total_budget_usd": daily_budget * trip_days,
            "status": "draft",
        })
        await self.db.flush()

        items_to_create = [
            {
                "itinerary_id": itinerary.id,
                "day": item.day,
                "time_slot": item.time_slot,
                "category": item.category,
                "title": item.title,
                "description": item.description,
                "location": item.location,
                "latitude": item.latitude,
                "longitude": item.longitude,
                "price_usd": item.price_usd,
                "item_metadata": {"source": "llm"},
            }
            for item in result.items
        ]
        for item_data in items_to_create:
            await self.item_repo.create(item_data)

        spent = sum(i["price_usd"] for i in items_to_create)
        await self.itinerary_repo.update(itinerary.id, {"spent_usd": spent, "ai_reasoning": result.reasoning})
        await self.db.commit()

        return await self.get_itinerary(user_id, itinerary.id)

    def _build_ai_prompt(self, search, daily_budget, interests, pace, trip_days) -> str:
        return (
            f"Plan a {trip_days}-day trip to {search.destination}"
            + (f" from {search.origin}" if search.origin else "")
            + f", departing {search.departure_date.isoformat()}"
            + (f" and returning {search.return_date.isoformat()}" if search.return_date else "")
            + f", for {search.travelers} traveler(s). "
            f"Daily budget: ${daily_budget:.0f} USD. "
            f"Interests: {', '.join(interests) if interests else 'general sightseeing'}. "
            f"Pace: {pace}."
        )

    def _assemble_items(self, itinerary_id, search, flights, hotels, weather, activities, interests, pace, trip_days) -> List[dict]:
        items: List[dict] = []

        if flights:
            best_flight = flights[0]
            items.append({
                "itinerary_id": itinerary_id, "day": 1, "time_slot": "morning",
                "category": "flight", "title": f"Flight {best_flight.flight_number} to {search.destination}",
                "description": f"{best_flight.airline}, {best_flight.duration_minutes} min, {best_flight.stops} stop(s)",
                "price_usd": best_flight.price_usd,
                "item_metadata": {"flight_id": best_flight.flight_id},
            })

        if hotels:
            best_hotel = hotels[0]
            items.append({
                "itinerary_id": itinerary_id, "day": 1, "time_slot": "afternoon",
                "category": "hotel_checkin", "title": f"Check in: {best_hotel.name}",
                "description": f"{best_hotel.star_rating}-star, {best_hotel.address}",
                "location": best_hotel.address,
                "price_usd": best_hotel.price_per_night_usd * trip_days,
                "item_metadata": {"hotel_id": best_hotel.hotel_id},
            })
            if trip_days > 1:
                items.append({
                    "itinerary_id": itinerary_id, "day": trip_days, "time_slot": "evening",
                    "category": "hotel_checkout", "title": f"Check out: {best_hotel.name}",
                    "price_usd": 0,
                })

        scored_activities = self._score_activities(activities, interests)
        max_per_day = PACE_ACTIVITIES_PER_DAY.get(pace, 2)
        activity_idx = 0
        for day in range(1, trip_days + 1):
            day_weather = weather[day - 1] if day - 1 < len(weather) else None
            slots_for_day = TIME_SLOTS if not (day_weather and "rain" in day_weather.condition) else ["morning", "evening"]
            picks = self._order_by_proximity(scored_activities[activity_idx: activity_idx + max_per_day])
            activity_idx += max_per_day
            for slot, activity in zip(slots_for_day, picks):
                items.append({
                    "itinerary_id": itinerary_id, "day": day, "time_slot": slot,
                    "category": "activity", "title": activity.name,
                    "description": activity.category, "location": activity.address,
                    "latitude": activity.latitude, "longitude": activity.longitude,
                    "price_usd": activity.price_usd,
                    "item_metadata": {"attraction_id": activity.attraction_id, "source": activity.source},
                })

        return items

    def _score_activities(self, activities, interests):
        interests_lower = [i.lower() for i in interests]

        def score(a):
            match = any(i in a.category.lower() or i in a.name.lower() for i in interests_lower)
            return (-a.rating - (5 if match else 0))

        return sorted(activities, key=score)

    def _order_by_proximity(self, activities):
        if len(activities) <= 1:
            return activities
        ordered = [activities[0]]
        remaining = list(activities[1:])
        while remaining:
            last = ordered[-1]
            remaining.sort(key=lambda a: _haversine_km(last.latitude, last.longitude, a.latitude, a.longitude))
            ordered.append(remaining.pop(0))
        return ordered

    def _build_reasoning(self, items, trip_days, interests, daily_budget, weather) -> str:
        weather_note = ""
        if weather:
            avg_high = sum(w.temp_high_c for w in weather) / len(weather)
            weather_note = f" Average high of {avg_high:.0f}°C expected."
        return (
            f"Selected {len(items)} item(s) across {trip_days} day(s), prioritizing activities matching "
            f"interests {interests or 'general sightseeing'} within a daily budget of ${daily_budget:.0f}.{weather_note}"
        )

    async def list_itineraries(self, user_id: UUID) -> List[ItineraryResponse]:
        itineraries = await self.itinerary_repo.list_by_user(user_id)
        return [ItineraryResponse.model_validate(i) for i in itineraries]

    async def get_itinerary(self, user_id: UUID, itinerary_id: UUID) -> ItineraryResponse:
        itinerary = await self.itinerary_repo.get_with_items(itinerary_id)
        if not itinerary or itinerary.user_id != user_id:
            raise ItineraryNotFound()
        return ItineraryResponse.model_validate(itinerary)

    async def update_itinerary(self, user_id: UUID, itinerary_id: UUID, data: ItineraryUpdate) -> ItineraryResponse:
        itinerary = await self.itinerary_repo.get_by_id(itinerary_id)
        if not itinerary or itinerary.user_id != user_id:
            raise ItineraryNotFound()
        updates = data.model_dump(exclude_unset=True)
        if updates:
            await self.itinerary_repo.update(itinerary_id, updates)
        await self.db.commit()
        return await self.get_itinerary(user_id, itinerary_id)

    async def delete_itinerary(self, user_id: UUID, itinerary_id: UUID) -> bool:
        itinerary = await self.itinerary_repo.get_by_id(itinerary_id)
        if not itinerary or itinerary.user_id != user_id:
            raise ItineraryNotFound()
        deleted = await self.itinerary_repo.delete(itinerary_id)
        await self.db.commit()
        return deleted

# Alias for service compatibility
ItineraryService = ItineraryController
