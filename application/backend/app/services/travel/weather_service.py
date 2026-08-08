import json
import logging
from datetime import date
from typing import List, Optional
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.schemas.travel.search import WeatherForecast

logger = logging.getLogger(__name__)

GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"

_WEATHER_CODES = {
    0: "clear sky", 1: "mainly clear", 2: "partly cloudy", 3: "overcast",
    45: "fog", 48: "depositing rime fog",
    51: "light drizzle", 53: "moderate drizzle", 55: "dense drizzle",
    61: "slight rain", 63: "moderate rain", 65: "heavy rain",
    71: "slight snow", 73: "moderate snow", 75: "heavy snow",
    80: "rain showers", 81: "moderate rain showers", 82: "violent rain showers",
    95: "thunderstorm", 96: "thunderstorm with hail", 99: "thunderstorm with heavy hail",
}


class WeatherService:
    async def geocode(self, location: str) -> Optional[dict]:
        cache_key = f"travel:geocode:{location.strip().lower()}"
        cached = await redis_service.get(cache_key)
        if cached:
            return json.loads(cached)

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(GEOCODING_URL, params={"name": location, "count": 1})
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"Open-Meteo geocoding error for '{location}': {e}")
            return None

        results = data.get("results") or []
        if not results:
            return None

        result = {
            "name": results[0]["name"],
            "latitude": results[0]["latitude"],
            "longitude": results[0]["longitude"],
            "country": results[0].get("country"),
        }
        await redis_service.set(cache_key, json.dumps(result), expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS)
        return result

    async def get_forecast(self, location: str, start_date: date, end_date: date) -> List[WeatherForecast]:
        geo = await self.geocode(location)
        if not geo:
            return []

        cache_key = f"travel:weather:{geo['latitude']}:{geo['longitude']}:{start_date}:{end_date}"
        cached = await redis_service.get(cache_key)
        if cached:
            return [WeatherForecast(**item) for item in json.loads(cached)]

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(FORECAST_URL, params={
                    "latitude": geo["latitude"],
                    "longitude": geo["longitude"],
                    "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max,weathercode",
                    "timezone": "auto",
                    "start_date": start_date.isoformat(),
                    "end_date": end_date.isoformat(),
                })
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"Open-Meteo forecast error for '{location}': {e}")
            return []

        daily = data.get("daily") or {}
        days = daily.get("time") or []
        forecasts: List[WeatherForecast] = []
        for i, day_str in enumerate(days):
            forecasts.append(WeatherForecast(
                date=day_str,
                location=geo["name"],
                temp_high_c=daily["temperature_2m_max"][i],
                temp_low_c=daily["temperature_2m_min"][i],
                condition=_WEATHER_CODES.get(daily["weathercode"][i], "unknown"),
                precipitation_mm=daily["precipitation_sum"][i],
                wind_kph=daily["windspeed_10m_max"][i],
            ))

        await redis_service.set(
            cache_key,
            json.dumps([f.model_dump(mode="json") for f in forecasts]),
            expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS,
        )
        return forecasts


weather_service = WeatherService()
