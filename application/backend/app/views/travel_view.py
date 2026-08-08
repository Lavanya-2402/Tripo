from datetime import date
from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, Query, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_session
from app.core.security import get_current_user
from app.models.user.user import User
from app.schemas.travel.profile import TravelerProfileUpdate, TravelerProfileResponse
from app.schemas.travel.search import (
    TravelSearchRequest,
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
from app.schemas.travel.itinerary import ItineraryResponse, ItineraryUpdate
from app.schemas.travel.booking import BookingDraftRequest, BookingCancelRequest, BookingResponse
from app.schemas.travel.disruption import DisruptionAlertResponse
from app.controllers.travel_profile_controller import TravelProfileController
from app.controllers.travel_search_controller import TravelSearchController
from app.controllers.itinerary_controller import ItineraryController
from app.controllers.booking_controller import BookingController
from app.controllers.disruption_controller import DisruptionController

class WishlistItemRequest(BaseModel):
    name: str
    category: str
    location: str
    price_tier: Optional[str] = "$$"
    rating: Optional[float] = 5.0
    emoji: Optional[str] = None

router = APIRouter(prefix="/travel", tags=["Travel"])

# --------------------------------------------------------------------------
# Traveler Profile
# --------------------------------------------------------------------------

@router.get("/profile", response_model=TravelerProfileResponse)
async def get_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Get (or create) the current user's traveler profile."""
    controller = TravelProfileController(db)
    return await controller.get_or_create_profile(current_user.id)

@router.put("/profile", response_model=TravelerProfileResponse)
async def update_profile(
    data: TravelerProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Update the current user's traveler profile."""
    controller = TravelProfileController(db)
    return await controller.update_profile(current_user.id, data)

# --------------------------------------------------------------------------
# Search
# --------------------------------------------------------------------------

@router.get("/search/flights", response_model=List[FlightResult])
async def search_flights(
    destination: str = Query(...),
    departure_date: date = Query(...),
    origin: Optional[str] = Query(None),
    max_price: Optional[float] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Search synthetic flight inventory."""
    controller = TravelSearchController(db)
    return await controller.search_flights(destination, departure_date, origin, max_price)

@router.get("/search/hotels", response_model=List[HotelResult])
async def search_hotels(
    city: str = Query(...),
    max_price_per_night: Optional[float] = Query(None),
    checkin: Optional[date] = Query(None),
    checkout: Optional[date] = Query(None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Search hotels (real inventory via LiteAPI if configured, else synthetic)."""
    controller = TravelSearchController(db)
    return await controller.search_hotels(city, max_price_per_night, checkin, checkout)

@router.get("/search/activities", response_model=List[AttractionResult])
async def search_activities(
    city: str = Query(...),
    radius_km: float = Query(5.0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Search nearby attractions via OpenTripMap (requires OPENTRIPMAP_API_KEY)."""
    controller = TravelSearchController(db)
    return await controller.search_activities(city, radius_km)

@router.get("/search/weather", response_model=List[WeatherForecast])
async def get_weather(
    location: str = Query(...),
    start_date: date = Query(...),
    end_date: date = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Get a daily weather forecast for a location via Open-Meteo."""
    controller = TravelSearchController(db)
    return await controller.get_weather(location, start_date, end_date)

@router.get("/currency/convert", response_model=CurrencyConvertResponse)
async def convert_currency(
    amount: float = Query(..., gt=0),
    from_currency: str = Query(..., min_length=3, max_length=3),
    to_currency: str = Query(..., min_length=3, max_length=3),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Convert an amount between currencies via Frankfurter."""
    controller = TravelSearchController(db)
    data = CurrencyConvertRequest(amount=amount, from_currency=from_currency, to_currency=to_currency)
    return await controller.convert_currency(data)

@router.get("/search/events", response_model=List[EventResult])
async def search_events(
    city: str = Query(...),
    start_date: date = Query(...),
    end_date: date = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Search local events via Ticketmaster (requires TICKETMASTER_API_KEY)."""
    controller = TravelSearchController(db)
    return await controller.search_events(city, start_date, end_date)

# --------------------------------------------------------------------------
# Practical / Safety Info
# --------------------------------------------------------------------------

@router.get("/info/air-quality", response_model=Optional[AirQualityResponse])
async def get_air_quality(
    location: str = Query(...),
    target_date: date = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Get air quality (AQI/PM2.5/PM10/UV) for a location via Open-Meteo."""
    controller = TravelSearchController(db)
    return await controller.get_air_quality(location, target_date)

@router.get("/info/holidays", response_model=List[HolidayResult])
async def get_holidays(
    country_code: str = Query(..., min_length=2, max_length=2),
    year: int = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Get public holidays for a country/year via Nager.Date."""
    controller = TravelSearchController(db)
    return await controller.get_holidays(country_code, year)

@router.get("/info/country", response_model=Optional[CountryInfoResponse])
async def get_country_info(
    country: str = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Get country info (region, currency, languages, emergency numbers) via REST Countries."""
    controller = TravelSearchController(db)
    return await controller.get_country_info(country)

# --------------------------------------------------------------------------
# Itineraries
# --------------------------------------------------------------------------

@router.post("/itineraries", response_model=ItineraryResponse, status_code=status.HTTP_201_CREATED)
async def create_itinerary(
    search: TravelSearchRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Create a new itinerary, auto-assembled from live search results."""
    controller = ItineraryController(db)
    return await controller.create_itinerary(current_user.id, search, user_email=current_user.email, user_name=current_user.name)

@router.post("/itineraries/ai", response_model=ItineraryResponse, status_code=status.HTTP_201_CREATED)
async def create_itinerary_ai(
    search: TravelSearchRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Create a new itinerary via the Gemini agent (falls back to the rule-based planner on any failure)."""
    controller = ItineraryController(db)
    return await controller.create_itinerary_ai(current_user.id, search, user_email=current_user.email, user_name=current_user.name)

@router.get("/itineraries", response_model=List[ItineraryResponse])
async def list_itineraries(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """List all itineraries for the current user."""
    controller = ItineraryController(db)
    return await controller.list_itineraries(current_user.id)

@router.get("/itineraries/{itinerary_id}", response_model=ItineraryResponse)
async def get_itinerary(
    itinerary_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Get a specific itinerary with its day-by-day items."""
    controller = ItineraryController(db)
    return await controller.get_itinerary(current_user.id, itinerary_id)

@router.put("/itineraries/{itinerary_id}", response_model=ItineraryResponse)
async def update_itinerary(
    itinerary_id: UUID,
    data: ItineraryUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Update itinerary metadata (title/status)."""
    controller = ItineraryController(db)
    return await controller.update_itinerary(current_user.id, itinerary_id, data)

@router.delete("/itineraries/{itinerary_id}", status_code=status.HTTP_200_OK)
async def delete_itinerary(
    itinerary_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Delete an itinerary."""
    controller = ItineraryController(db)
    deleted = await controller.delete_itinerary(current_user.id, itinerary_id)
    return {"success": deleted}

# --------------------------------------------------------------------------
# Bookings (draft/confirm are always two separate, explicit calls)
# --------------------------------------------------------------------------

@router.post("/bookings/draft", response_model=BookingResponse, status_code=status.HTTP_201_CREATED)
async def create_booking_draft(
    data: BookingDraftRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Create a draft booking for an itinerary item. Never auto-confirmed."""
    controller = BookingController(db)
    return await controller.create_draft(current_user.id, data)

@router.post("/bookings/{booking_id}/confirm", response_model=BookingResponse)
async def confirm_booking(
    booking_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Explicitly confirm a draft booking."""
    controller = BookingController(db)
    return await controller.confirm_booking(current_user.id, booking_id)

@router.get("/bookings", response_model=List[BookingResponse])
async def list_bookings(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """List all bookings for the current user."""
    controller = BookingController(db)
    return await controller.list_bookings(current_user.id)

@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
async def cancel_booking(
    booking_id: UUID,
    data: BookingCancelRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Cancel a booking and calculate its eligible/final refund per Tripo's cancellation policy (POLICY 4/5)."""
    controller = BookingController(db)
    return await controller.cancel_booking(current_user.id, booking_id, data)

# --------------------------------------------------------------------------
# Disruptions
# --------------------------------------------------------------------------

@router.post("/disruptions/check", response_model=List[DisruptionAlertResponse])
async def check_disruptions(
    itinerary_id: UUID = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Manually trigger a disruption check for an itinerary."""
    controller = DisruptionController(db)
    return await controller.check_disruptions(itinerary_id, current_user.id)

@router.post("/itineraries/{itinerary_id}/replan", response_model=ItineraryResponse)
async def replan_itinerary(
    itinerary_id: UUID,
    alert_id: UUID = Query(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Re-plan an itinerary in response to a specific disruption alert."""
    controller = DisruptionController(db)
    return await controller.replan_itinerary(current_user.id, itinerary_id, alert_id)

# --------------------------------------------------------------------------
# Wishlist & Bookmarks
# --------------------------------------------------------------------------

@router.get("/wishlist")
async def list_wishlist(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """List all saved wishlist spots for the current traveler."""
    result = await db.execute(
        text("SELECT id, user_id, name, category, rating, location, price_tier, emoji, created_at FROM wishlist_items WHERE user_id = :user_id ORDER BY created_at DESC"),
        {"user_id": current_user.id}
    )
    items = []
    for row in result.all():
        items.append({
            "id": str(row[0]),
            "user_id": str(row[1]),
            "name": row[2],
            "category": row[3],
            "rating": float(row[4]) if row[4] is not None else 5.0,
            "location": row[5],
            "price_tier": row[6],
            "emoji": row[7],
            "created_at": row[8].isoformat() if row[8] else None
        })
    return items

@router.post("/wishlist")
async def add_wishlist_item(
    data: WishlistItemRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Add a new landmark, hotel, or restaurant spot to the user's wishlist."""
    result = await db.execute(
        text("""
            INSERT INTO wishlist_items (user_id, name, category, rating, location, price_tier, emoji)
            VALUES (:user_id, :name, :category, :rating, :location, :price_tier, :emoji)
            RETURNING id, user_id, name, category, rating, location, price_tier, emoji, created_at
        """),
        {
            "user_id": current_user.id,
            "name": data.name,
            "category": data.category,
            "rating": data.rating,
            "location": data.location,
            "price_tier": data.price_tier,
            "emoji": data.emoji
        }
    )
    await db.commit()
    row = result.first()
    if not row:
        return {"error": "Failed to create wishlist item"}
    return {
        "id": str(row[0]),
        "user_id": str(row[1]),
        "name": row[2],
        "category": row[3],
        "rating": float(row[4]) if row[4] is not None else 5.0,
        "location": row[5],
        "price_tier": row[6],
        "emoji": row[7],
        "created_at": row[8].isoformat() if row[8] else None
    }

@router.delete("/wishlist/{item_id}")
async def delete_wishlist_item(
    item_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Remove a spot from the user's saved wishlist."""
    await db.execute(
        text("DELETE FROM wishlist_items WHERE id = :id AND user_id = :user_id"),
        {"id": item_id, "user_id": current_user.id}
    )
    await db.commit()
    return {"success": True}
