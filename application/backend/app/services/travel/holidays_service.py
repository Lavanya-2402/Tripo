import json
import logging
from typing import List
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.schemas.travel.search import HolidayResult

logger = logging.getLogger(__name__)

NAGER_URL = "https://date.nager.at/api/v3/PublicHolidays"


class HolidaysService:
    async def get_holidays(self, country_code: str, year: int) -> List[HolidayResult]:
        country_code = country_code.strip().upper()
        cache_key = f"travel:holidays:{country_code}:{year}"
        cached = await redis_service.get(cache_key)
        if cached:
            return [HolidayResult(**item) for item in json.loads(cached)]

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(f"{NAGER_URL}/{year}/{country_code}")
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"Nager.Date holidays error for '{country_code}' {year}: {e}")
            return []

        results = [
            HolidayResult(
                date=h["date"],
                name=h.get("name", ""),
                local_name=h.get("localName", h.get("name", "")),
                country_code=country_code,
            )
            for h in data
        ]

        await redis_service.set(
            cache_key,
            json.dumps([r.model_dump(mode="json") for r in results]),
            expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS,
        )
        return results


holidays_service = HolidaysService()
