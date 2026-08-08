import json
import logging
from datetime import date, timedelta
from pathlib import Path
from typing import List, Optional
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.services.travel.weather_service import weather_service
from app.schemas.travel.search import HotelResult

logger = logging.getLogger(__name__)

DATA_FILE = Path(__file__).resolve().parents[2] / "data" / "travel" / "hotels.json"

LITEAPI_BASE_URL = "https://api.liteapi.travel/v3.0"


class HotelsService:
    def __init__(self):
        self._hotels: List[dict] = []
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                self._hotels = json.load(f)
        except Exception as e:
            logger.error(f"Failed to load synthetic hotel data: {e}")

    async def _search_liteapi(
        self, city: str, checkin: date, checkout: date, max_price_per_night: Optional[float]
    ) -> List[HotelResult]:
        geo = await weather_service.geocode(city)
        if not geo:
            return []

        headers = {"X-API-Key": settings.LITEAPI_API_KEY}
        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                hotels_resp = await client.get(
                    f"{LITEAPI_BASE_URL}/data/hotels",
                    params={"latitude": geo["latitude"], "longitude": geo["longitude"], "radius": 15000, "limit": 20},
                    headers=headers,
                )
                hotels_resp.raise_for_status()
                hotel_list = (hotels_resp.json() or {}).get("data") or []
                hotel_ids = [h["id"] for h in hotel_list if h.get("id")]
                if not hotel_ids:
                    return []

                rates_resp = await client.post(
                    f"{LITEAPI_BASE_URL}/hotels/rates",
                    json={
                        "hotelIds": hotel_ids,
                        "checkin": checkin.isoformat(),
                        "checkout": checkout.isoformat(),
                        "currency": "USD",
                        "guestNationality": "US",
                        "occupancies": [{"adults": 1}],
                    },
                    headers=headers,
                )
                rates_resp.raise_for_status()
                rate_list = (rates_resp.json() or {}).get("data") or []
        except Exception as e:
            logger.error(f"LiteAPI hotel search error for '{city}': {e}")
            return []

        hotels_by_id = {h["id"]: h for h in hotel_list}
        nights = max((checkout - checkin).days, 1)
        results: List[HotelResult] = []
        for rate_entry in rate_list:
            hotel = hotels_by_id.get(rate_entry.get("hotelId"))
            offers = rate_entry.get("roomTypes") or []
            if not hotel or not offers:
                continue
            try:
                total_price = float(offers[0]["offerRetailRate"]["amount"])
            except (KeyError, IndexError, ValueError, TypeError):
                continue
            price_per_night = total_price / nights

            if max_price_per_night is not None and price_per_night > max_price_per_night:
                continue

            results.append(HotelResult(
                hotel_id=str(hotel.get("id", "")),
                name=hotel.get("name", ""),
                address=hotel.get("address", city),
                city=city,
                star_rating=float(hotel.get("starRating") or 0),
                user_rating=float(hotel.get("rating") or hotel.get("starRating") or 0),
                price_per_night_usd=round(price_per_night, 2),
                amenities=hotel.get("hotelFacilities") or [],
                room_type=(offers[0].get("name") or "standard"),
                cancellation_policy="see provider",
                source="liteapi",
            ))

        results.sort(key=lambda r: -r.user_rating)
        return results

    def _search_synthetic(self, city: str, max_price_per_night: Optional[float]) -> List[HotelResult]:
        city_key = city.strip().lower()
        results: List[HotelResult] = []
        for hotel in self._hotels:
            if hotel["city"].strip().lower() != city_key:
                continue
            if max_price_per_night is not None and hotel["price_per_night_usd"] > max_price_per_night:
                continue
            results.append(HotelResult(
                hotel_id=hotel["hotel_id"],
                name=hotel["name"],
                address=hotel["address"],
                city=hotel["city"],
                star_rating=hotel["star_rating"],
                user_rating=hotel["user_rating"],
                price_per_night_usd=hotel["price_per_night_usd"],
                amenities=hotel["amenities"],
                room_type=hotel["room_type"],
                cancellation_policy=hotel["cancellation_policy"],
                source="synthetic",
            ))

        results.sort(key=lambda r: -r.user_rating)
        return results

    async def search(
        self,
        city: str,
        max_price_per_night: Optional[float] = None,
        checkin: Optional[date] = None,
        checkout: Optional[date] = None,
    ) -> List[HotelResult]:
        if settings.LITEAPI_API_KEY:
            resolved_checkin = checkin or (date.today() + timedelta(days=30))
            resolved_checkout = checkout or (resolved_checkin + timedelta(days=1))
            if resolved_checkout <= resolved_checkin:
                resolved_checkout = resolved_checkin + timedelta(days=1)

            cache_key = f"travel:hotels:liteapi:{city.strip().lower()}:{resolved_checkin}:{resolved_checkout}:{max_price_per_night}"
            cached = await redis_service.get(cache_key)
            if cached:
                return [HotelResult(**item) for item in json.loads(cached)]

            liteapi_results = await self._search_liteapi(city, resolved_checkin, resolved_checkout, max_price_per_night)
            if liteapi_results:
                await redis_service.set(
                    cache_key,
                    json.dumps([r.model_dump(mode="json") for r in liteapi_results]),
                    expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS,
                )
                return liteapi_results
            # LiteAPI returned nothing (no sandbox inventory for this area, or a transient error) -> fall through to synthetic

        return self._search_synthetic(city, max_price_per_night)


hotels_service = HotelsService()
