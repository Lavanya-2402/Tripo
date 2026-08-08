"""Shared async tool functions wrapping Tripo's travel services.

Both the Gemini agent (app/services/llm/gemini_service.py) and the MCP server
(app/mcp/server.py) call these directly, so there is exactly one implementation
of "what each tool does" for either consumer to introspect and invoke.
"""
from datetime import date
from typing import List, Optional
from app.services.travel.flights_service import flights_service
from app.services.travel.hotels_service import hotels_service
from app.services.travel.attractions_service import attractions_service
from app.services.travel.weather_service import weather_service
from app.services.travel.currency_service import currency_service
from app.services.travel.air_quality_service import air_quality_service
from app.services.travel.holidays_service import holidays_service
from app.services.travel.country_info_service import country_info_service
from app.services.travel.events_service import events_service


async def search_flights(destination: str, departure_date: str, origin: Optional[str] = None) -> List[dict]:
    """Search flights to a destination city or airport code on a given date (YYYY-MM-DD), optionally from an origin city/airport."""
    results = await flights_service.search(
        destination=destination, departure_date=date.fromisoformat(departure_date), origin=origin
    )
    return [r.model_dump(mode="json") for r in results]


async def search_hotels(
    city: str, checkin: str, checkout: str, max_price_per_night: Optional[float] = None
) -> List[dict]:
    """Search hotels in a city for a check-in/check-out date range (YYYY-MM-DD), optionally capped at a max nightly price in USD."""
    results = await hotels_service.search(
        city=city,
        max_price_per_night=max_price_per_night,
        checkin=date.fromisoformat(checkin),
        checkout=date.fromisoformat(checkout),
    )
    return [r.model_dump(mode="json") for r in results]


async def search_activities(city: str, radius_km: float = 5.0) -> List[dict]:
    """Search tourist attractions and activities near a city."""
    results = await attractions_service.search(city=city, radius_km=radius_km)
    return [r.model_dump(mode="json") for r in results]


async def get_weather(location: str, start_date: str, end_date: str) -> List[dict]:
    """Get a daily weather forecast for a location between two dates (YYYY-MM-DD)."""
    results = await weather_service.get_forecast(
        location=location, start_date=date.fromisoformat(start_date), end_date=date.fromisoformat(end_date)
    )
    return [r.model_dump(mode="json") for r in results]


async def convert_currency(amount: float, from_currency: str, to_currency: str) -> Optional[dict]:
    """Convert an amount from one 3-letter currency code to another (e.g. USD to EUR)."""
    result = await currency_service.convert(amount, from_currency, to_currency)
    return result.model_dump(mode="json") if result else None


async def get_air_quality(location: str, target_date: str) -> Optional[dict]:
    """Get air quality (US AQI, PM2.5, PM10, max UV index) for a location on a date (YYYY-MM-DD)."""
    result = await air_quality_service.get_air_quality(location=location, target_date=date.fromisoformat(target_date))
    return result.model_dump(mode="json") if result else None


async def get_holidays(country_code: str, year: int) -> List[dict]:
    """Get public holidays for a 2-letter country code (e.g. 'FR') and calendar year."""
    results = await holidays_service.get_holidays(country_code=country_code, year=year)
    return [r.model_dump(mode="json") for r in results]


async def get_country_info(country: str) -> Optional[dict]:
    """Get country info: region, capital, currencies, languages, emergency numbers. Accepts a country name or 2-letter code."""
    result = await country_info_service.get_country_info(country=country)
    return result.model_dump(mode="json") if result else None


async def search_events(city: str, start_date: str, end_date: str) -> List[dict]:
    """Search local events (concerts, sports, festivals) in a city between two dates (YYYY-MM-DD)."""
    results = await events_service.search(
        city=city, start_date=date.fromisoformat(start_date), end_date=date.fromisoformat(end_date)
    )
    return [r.model_dump(mode="json") for r in results]


ALL_TOOLS = [
    search_flights,
    search_hotels,
    search_activities,
    get_weather,
    convert_currency,
    get_air_quality,
    get_holidays,
    get_country_info,
    search_events,
]
