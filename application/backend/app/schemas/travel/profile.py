from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field

class TravelerProfileUpdate(BaseModel):
    traveler_type: Optional[str] = None
    pace: Optional[str] = None
    budget_tier: Optional[str] = None
    daily_budget_usd: Optional[float] = Field(default=None, ge=10, le=50000)
    cuisine_preferences: Optional[List[str]] = None
    dietary_restrictions: Optional[List[str]] = None
    accommodation_style: Optional[str] = None
    transport_preference: Optional[str] = None
    accessibility_needs: Optional[List[str]] = None
    interests: Optional[List[str]] = None
    avoid: Optional[List[str]] = None
    home_airport: Optional[str] = None
    preferred_airlines: Optional[List[str]] = None
    seat_preference: Optional[str] = None
    home_currency: Optional[str] = None

class TravelerProfileResponse(BaseModel):
    id: UUID
    user_id: UUID
    traveler_type: str
    pace: str
    budget_tier: str
    daily_budget_usd: float
    cuisine_preferences: List[str]
    dietary_restrictions: List[str]
    accommodation_style: Optional[str] = None
    transport_preference: Optional[str] = None
    accessibility_needs: List[str]
    interests: List[str]
    avoid: List[str]
    home_airport: Optional[str] = None
    preferred_airlines: List[str]
    seat_preference: Optional[str] = None
    home_currency: str

    model_config = ConfigDict(from_attributes=True)
