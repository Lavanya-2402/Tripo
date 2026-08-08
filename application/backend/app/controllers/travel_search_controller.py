from datetime import date
from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.services.travel.weather_service import weather_service
from app.services.travel.currency_service import currency_service
from app.services.travel.attractions_service import attractions_service
from app.services.travel.flights_service import flights_service
from app.services.travel.hotels_service import hotels_service
from app.services.travel.air_quality_service import air_quality_service
from app.services.travel.holidays_service import holidays_service
from app.services.travel.country_info_service import country_info_service
from app.services.travel.events_service import events_service
from app.schemas.travel.search import (
    FlightResult,
    HotelResult,
    AttractionResult,
    WeatherForecast,
    CurrencyConvertRequest,
    CurrencyConvertResponse,
    AirQualityResponse,
    HolidayResult,
    CountryInfoResponse,
    EventResult,
)
from app.core.exceptions import ValidationException


class TravelSearchController:
    """MVC Controller handling travel search: flights, hotels, activities, weather, currency."""
    def __init__(self, db: AsyncSession = None):
        self.db = db

    async def search_flights(
        self, destination: str, departure_date: date, origin: Optional[str] = None, max_price: Optional[float] = None
    ) -> List[FlightResult]:
        return await flights_service.search(
            destination=destination, departure_date=departure_date, origin=origin, max_price=max_price
        )

    async def search_hotels(
        self,
        city: str,
        max_price_per_night: Optional[float] = None,
        checkin: Optional[date] = None,
        checkout: Optional[date] = None,
    ) -> List[HotelResult]:
        return await hotels_service.search(
            city=city, max_price_per_night=max_price_per_night, checkin=checkin, checkout=checkout
        )

    async def search_activities(self, city: str, radius_km: float = 5.0) -> List[AttractionResult]:
        return await attractions_service.search(city=city, radius_km=radius_km)

    async def get_weather(self, location: str, start_date: date, end_date: date) -> List[WeatherForecast]:
        return await weather_service.get_forecast(location=location, start_date=start_date, end_date=end_date)

    async def convert_currency(self, data: CurrencyConvertRequest) -> CurrencyConvertResponse:
        result = await currency_service.convert(data.amount, data.from_currency, data.to_currency)
        if result is None:
            raise ValidationException(f"Could not convert {data.from_currency} to {data.to_currency}")
        return result

    async def search_events(self, city: str, start_date: date, end_date: date) -> List[EventResult]:
        return await events_service.search(city=city, start_date=start_date, end_date=end_date)

    async def get_air_quality(self, location: str, target_date: date) -> Optional[AirQualityResponse]:
        return await air_quality_service.get_air_quality(location=location, target_date=target_date)

    async def get_holidays(self, country_code: str, year: int) -> List[HolidayResult]:
        return await holidays_service.get_holidays(country_code=country_code, year=year)

    async def get_country_info(self, country: str) -> Optional[CountryInfoResponse]:
        return await country_info_service.get_country_info(country=country)

# Alias for service compatibility
TravelSearchService = TravelSearchController
