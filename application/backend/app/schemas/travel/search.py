from datetime import date, datetime
from typing import Optional, List
from pydantic import BaseModel, Field

class TravelSearchRequest(BaseModel):
    destination: str = Field(min_length=1, max_length=200)
    origin: Optional[str] = Field(default=None, max_length=200)
    departure_date: date
    return_date: Optional[date] = None
    travelers: int = Field(default=1, ge=1, le=20)
    budget_per_day_usd: Optional[float] = Field(default=None, ge=10)
    interests: List[str] = Field(default_factory=list)

class FlightResult(BaseModel):
    flight_id: str
    airline: str
    airline_code: str
    flight_number: str
    origin_airport: str
    destination_airport: str
    departure: datetime
    arrival: datetime
    duration_minutes: int
    stops: int = 0
    price_usd: float
    cabin_class: str = "economy"
    seats_available: int = 0
    source: str = "synthetic"

class HotelResult(BaseModel):
    hotel_id: str
    name: str
    address: str
    city: str
    star_rating: float
    user_rating: float
    price_per_night_usd: float
    amenities: List[str] = Field(default_factory=list)
    room_type: str = "standard"
    cancellation_policy: str = "flexible"
    source: str = "synthetic"

class AttractionResult(BaseModel):
    attraction_id: str
    name: str
    category: str
    description: str = ""
    rating: float = 0
    price_usd: float = 0
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: str = ""
    source: str = "synthetic"

class WeatherForecast(BaseModel):
    date: date
    location: str
    temp_high_c: float
    temp_low_c: float
    condition: str
    precipitation_mm: float = 0
    wind_kph: float = 0

class CurrencyConvertRequest(BaseModel):
    amount: float = Field(gt=0)
    from_currency: str = Field(min_length=3, max_length=3)
    to_currency: str = Field(min_length=3, max_length=3)

class CurrencyConvertResponse(BaseModel):
    amount: float
    from_currency: str
    to_currency: str
    converted_amount: float
    rate: float

class AirQualityResponse(BaseModel):
    location: str
    date: date
    aqi_us: Optional[int] = None
    pm2_5: Optional[float] = None
    pm10: Optional[float] = None
    uv_index_max: Optional[float] = None
    source: str = "open-meteo"

class HolidayResult(BaseModel):
    date: date
    name: str
    local_name: str
    country_code: str

class CountryInfoResponse(BaseModel):
    name: str
    country_code: str
    region: str = ""
    subregion: str = ""
    capital: Optional[str] = None
    currencies: List[str] = Field(default_factory=list)
    languages: List[str] = Field(default_factory=list)
    emergency_numbers: dict = Field(default_factory=dict)
    timezones: List[str] = Field(default_factory=list)

class EventResult(BaseModel):
    event_id: str
    name: str
    category: str = ""
    start_datetime: Optional[datetime] = None
    venue: str = ""
    city: str = ""
    price_min_usd: Optional[float] = None
    price_max_usd: Optional[float] = None
    url: str = ""
    source: str = "ticketmaster"
