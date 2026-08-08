from datetime import date, datetime, time
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, ConfigDict

class ItineraryItemResponse(BaseModel):
    id: UUID
    day: int
    time_slot: str
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    category: str
    title: str
    description: Optional[str] = None
    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    price_usd: float
    booking_status: str
    booking_reference: Optional[str] = None
    notes: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class ItineraryItemUpdate(BaseModel):
    day: Optional[int] = None
    time_slot: Optional[str] = None
    start_time: Optional[time] = None
    end_time: Optional[time] = None
    title: Optional[str] = None
    notes: Optional[str] = None

class ItineraryResponse(BaseModel):
    id: UUID
    user_id: UUID
    title: str
    destination: str
    origin: Optional[str] = None
    departure_date: date
    return_date: Optional[date] = None
    travelers: int
    total_budget_usd: float
    spent_usd: float
    status: str
    version: int
    ai_reasoning: Optional[str] = None
    items: List[ItineraryItemResponse] = []
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ItineraryUpdate(BaseModel):
    title: Optional[str] = None
    status: Optional[str] = None
