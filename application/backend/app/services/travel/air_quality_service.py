import json
import logging
from datetime import date
from typing import Optional
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.services.travel.weather_service import weather_service
from app.schemas.travel.search import AirQualityResponse

logger = logging.getLogger(__name__)

AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"


class AirQualityService:
    async def get_air_quality(self, location: str, target_date: date) -> Optional[AirQualityResponse]:
        geo = await weather_service.geocode(location)
        if not geo:
            return None

        cache_key = f"travel:air_quality:{geo['latitude']}:{geo['longitude']}:{target_date}"
        cached = await redis_service.get(cache_key)
        if cached:
            return AirQualityResponse(**json.loads(cached))

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(AIR_QUALITY_URL, params={
                    "latitude": geo["latitude"],
                    "longitude": geo["longitude"],
                    "hourly": "pm2_5,pm10,us_aqi,uv_index",
                    "timezone": "auto",
                    "start_date": target_date.isoformat(),
                    "end_date": target_date.isoformat(),
                })
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"Open-Meteo air quality error for '{location}': {e}")
            return None

        hourly = data.get("hourly") or {}
        pm2_5_vals = [v for v in hourly.get("pm2_5", []) if v is not None]
        pm10_vals = [v for v in hourly.get("pm10", []) if v is not None]
        aqi_vals = [v for v in hourly.get("us_aqi", []) if v is not None]
        uv_vals = [v for v in hourly.get("uv_index", []) if v is not None]

        if not any([pm2_5_vals, pm10_vals, aqi_vals, uv_vals]):
            return None

        result = AirQualityResponse(
            location=geo["name"],
            date=target_date,
            aqi_us=round(max(aqi_vals)) if aqi_vals else None,
            pm2_5=round(max(pm2_5_vals), 1) if pm2_5_vals else None,
            pm10=round(max(pm10_vals), 1) if pm10_vals else None,
            uv_index_max=round(max(uv_vals), 1) if uv_vals else None,
        )

        await redis_service.set(
            cache_key,
            json.dumps(result.model_dump(mode="json")),
            expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS,
        )
        return result


air_quality_service = AirQualityService()
