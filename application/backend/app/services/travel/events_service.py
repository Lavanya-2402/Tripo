import json
import logging
from datetime import date
from typing import List
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.schemas.travel.search import EventResult

logger = logging.getLogger(__name__)

TICKETMASTER_URL = "https://app.ticketmaster.com/discovery/v2/events.json"


class EventsService:
    async def search(self, city: str, start_date: date, end_date: date, limit: int = 10) -> List[EventResult]:
        if not settings.TICKETMASTER_API_KEY:
            return []

        cache_key = f"travel:events:{city.strip().lower()}:{start_date}:{end_date}:{limit}"
        cached = await redis_service.get(cache_key)
        if cached:
            return [EventResult(**item) for item in json.loads(cached)]

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(TICKETMASTER_URL, params={
                    "apikey": settings.TICKETMASTER_API_KEY,
                    "city": city,
                    "startDateTime": f"{start_date.isoformat()}T00:00:00Z",
                    "endDateTime": f"{end_date.isoformat()}T23:59:59Z",
                    "size": limit,
                })
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"Ticketmaster search error for '{city}': {e}")
            return []

        events = ((data.get("_embedded") or {}).get("events")) or []
        results: List[EventResult] = []
        for event in events:
            venues = (event.get("_embedded") or {}).get("venues") or [{}]
            price_ranges = event.get("priceRanges") or [{}]
            classifications = event.get("classifications") or [{}]
            segment = (classifications[0].get("segment") or {}).get("name", "") if classifications else ""
            results.append(EventResult(
                event_id=event.get("id", ""),
                name=event.get("name", ""),
                category=segment,
                start_datetime=(event.get("dates") or {}).get("start", {}).get("dateTime"),
                venue=venues[0].get("name", ""),
                city=city,
                price_min_usd=price_ranges[0].get("min"),
                price_max_usd=price_ranges[0].get("max"),
                url=event.get("url", ""),
                source="ticketmaster",
            ))

        await redis_service.set(
            cache_key,
            json.dumps([r.model_dump(mode="json") for r in results]),
            expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS,
        )
        return results


events_service = EventsService()
