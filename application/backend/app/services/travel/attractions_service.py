import asyncio
import json
import logging
from typing import List
from urllib.parse import quote
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.services.travel.weather_service import weather_service
from app.schemas.travel.search import AttractionResult

logger = logging.getLogger(__name__)

OPENTRIPMAP_RADIUS_URL = "https://api.opentripmap.com/0.1/en/places/radius"
WIKIPEDIA_SUMMARY_URL = "https://en.wikipedia.org/api/rest_v1/page/summary"
WIKIPEDIA_ENRICH_LIMIT = 8


def _safe_float(value) -> float:
    try:
        return float(value)
    except (TypeError, ValueError):
        return 0.0


class AttractionsService:
    async def search(self, city: str, radius_km: float = 5.0, limit: int = 10) -> List[AttractionResult]:
        if not settings.OPENTRIPMAP_API_KEY:
            return []

        geo = await weather_service.geocode(city)
        if not geo:
            return []

        cache_key = f"travel:attractions:{geo['latitude']}:{geo['longitude']}:{radius_km}:{limit}"
        cached = await redis_service.get(cache_key)
        if cached:
            return [AttractionResult(**item) for item in json.loads(cached)]

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(OPENTRIPMAP_RADIUS_URL, params={
                    "radius": int(radius_km * 1000),
                    "lon": geo["longitude"],
                    "lat": geo["latitude"],
                    "limit": limit,
                    "rate": 2,
                    "format": "json",
                    "apikey": settings.OPENTRIPMAP_API_KEY,
                })
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"OpenTripMap search error for '{city}': {e}")
            return []

        results: List[AttractionResult] = []
        for place in data:
            point = place.get("point") or {}
            kinds = (place.get("kinds") or "attraction").split(",")
            results.append(AttractionResult(
                attraction_id=place.get("xid", ""),
                name=place.get("name") or kinds[0].replace("_", " ").title(),
                category=kinds[0],
                rating=_safe_float(place.get("rate")),
                latitude=point.get("lat"),
                longitude=point.get("lon"),
                address=city,
                source="opentripmap",
            ))

        await self._enrich_with_wikipedia(results[:WIKIPEDIA_ENRICH_LIMIT])

        await redis_service.set(
            cache_key,
            json.dumps([r.model_dump(mode="json") for r in results]),
            expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS,
        )
        return results

    async def _enrich_with_wikipedia(self, results: List[AttractionResult]) -> None:
        """Best-effort description enrichment; failures are silent and never affect the main result."""
        summaries = await asyncio.gather(
            *(self._fetch_wikipedia_summary(r.name) for r in results), return_exceptions=True
        )
        for result, summary in zip(results, summaries):
            if isinstance(summary, str) and summary:
                result.description = summary

    async def _fetch_wikipedia_summary(self, name: str) -> str:
        if not name:
            return ""
        try:
            async with httpx.AsyncClient(timeout=5.0) as client:
                response = await client.get(f"{WIKIPEDIA_SUMMARY_URL}/{quote(name)}")
                if response.status_code != 200:
                    return ""
                data = response.json()
                return (data.get("extract") or "")[:500]
        except Exception as e:
            logger.warning(f"Wikipedia summary fetch failed for '{name}': {e}")
            return ""


attractions_service = AttractionsService()
