from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.travel.disruption_repository import DisruptionAlertRepository
from app.repositories.travel.itinerary_repository import ItineraryRepository
from app.repositories.travel.itinerary_item_repository import ItineraryItemRepository
from app.services.travel.weather_service import weather_service
from app.services.travel.attractions_service import attractions_service
from app.constants.constants import DisruptionType, DisruptionSeverity
from app.schemas.travel.disruption import DisruptionAlertResponse
from app.schemas.travel.itinerary import ItineraryResponse
from app.core.exceptions import ItineraryNotFound

RAIN_ALERT_THRESHOLD_MM = 15.0


class DisruptionController:
    """MVC Controller handling disruption detection and re-planning."""
    def __init__(
        self,
        db: AsyncSession = None,
        disruption_repo: Optional[DisruptionAlertRepository] = None,
        itinerary_repo: Optional[ItineraryRepository] = None,
        item_repo: Optional[ItineraryItemRepository] = None,
    ):
        self.db = db
        self.disruption_repo = disruption_repo or DisruptionAlertRepository(db)
        self.itinerary_repo = itinerary_repo or ItineraryRepository(db)
        self.item_repo = item_repo or ItineraryItemRepository(db)

    async def check_disruptions(self, itinerary_id: UUID, user_id: Optional[UUID] = None) -> List[DisruptionAlertResponse]:
        itinerary = await self.itinerary_repo.get_with_items(itinerary_id)
        if not itinerary or (user_id and itinerary.user_id != user_id):
            raise ItineraryNotFound()

        forecast = await weather_service.get_forecast(
            location=itinerary.destination,
            start_date=itinerary.departure_date,
            end_date=itinerary.return_date or itinerary.departure_date,
        )

        existing_unresolved = await self.disruption_repo.list_unresolved(itinerary.id)
        already_flagged_dates = {a.description for a in existing_unresolved}

        alerts_created = []
        for day_forecast in forecast:
            is_severe = day_forecast.precipitation_mm >= RAIN_ALERT_THRESHOLD_MM or "thunderstorm" in day_forecast.condition
            if not is_severe:
                continue

            description = f"Severe weather expected on {day_forecast.date}: {day_forecast.condition}, {day_forecast.precipitation_mm}mm precipitation."
            if description in already_flagged_dates:
                continue

            affected_items = [i for i in itinerary.items if i.category == "activity"]
            alert = await self.disruption_repo.create({
                "itinerary_id": itinerary.id,
                "affected_item_id": affected_items[0].id if affected_items else None,
                "disruption_type": DisruptionType.WEATHER_ALERT.value,
                "severity": DisruptionSeverity.MEDIUM.value,
                "description": description,
            })
            alerts_created.append(alert)

        await self.db.commit()
        return [DisruptionAlertResponse.model_validate(a) for a in alerts_created]

    async def list_unresolved(self, itinerary_id: UUID) -> List[DisruptionAlertResponse]:
        alerts = await self.disruption_repo.list_unresolved(itinerary_id)
        return [DisruptionAlertResponse.model_validate(a) for a in alerts]

    async def replan_itinerary(self, user_id: UUID, itinerary_id: UUID, alert_id: UUID) -> ItineraryResponse:
        itinerary = await self.itinerary_repo.get_with_items(itinerary_id)
        if not itinerary or itinerary.user_id != user_id:
            raise ItineraryNotFound()

        alert = await self.disruption_repo.get_by_id(alert_id)
        if not alert or alert.itinerary_id != itinerary.id:
            raise ItineraryNotFound()

        if alert.affected_item_id:
            affected_item = next((i for i in itinerary.items if i.id == alert.affected_item_id), None)
            if affected_item and affected_item.category == "activity":
                alternatives = await attractions_service.search(city=itinerary.destination)
                current_xid = (affected_item.item_metadata or {}).get("attraction_id")
                alternatives = [a for a in alternatives if a.attraction_id != current_xid]
                if alternatives:
                    replacement = alternatives[0]
                    await self.item_repo.update(affected_item.id, {
                        "title": replacement.name,
                        "description": f"{replacement.category} (replanned due to disruption)",
                        "location": replacement.address,
                        "latitude": replacement.latitude,
                        "longitude": replacement.longitude,
                        "price_usd": replacement.price_usd,
                        "item_metadata": {"attraction_id": replacement.attraction_id, "source": replacement.source, "replanned": True},
                    })

        # Tracks how long the disruption sat unresolved (REQUIREMENT.md's <1min re-planning KPI).
        await self.disruption_repo.update(alert.id, {"resolved": True, "resolved_at": datetime.now(timezone.utc)})
        await self.itinerary_repo.update(itinerary.id, {"version": itinerary.version + 1})
        await self.db.commit()

        updated = await self.itinerary_repo.get_with_items(itinerary.id)
        return ItineraryResponse.model_validate(updated)

# Alias for service compatibility
DisruptionService = DisruptionController
