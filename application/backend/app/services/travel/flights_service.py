import json
import logging
import re
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import List, Optional
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.schemas.travel.search import FlightResult

logger = logging.getLogger(__name__)

DATA_FILE = Path(__file__).resolve().parents[2] / "data" / "travel" / "flights.json"

CITY_TO_AIRPORT = {
    "new york": "JFK", "paris": "CDG", "london": "LHR", "tokyo": "NRT",
    "los angeles": "LAX", "dubai": "DXB", "singapore": "SIN", "sydney": "SYD",
    "mumbai": "BOM", "rome": "FCO", "barcelona": "BCN", "frankfurt": "FRA",
    "hong kong": "HKG", "istanbul": "IST", "mexico city": "MEX",
    "sao paulo": "GRU", "miami": "MIA", "newark": "EWR",
}

AMADEUS_TOKEN_PATH = "/v1/security/oauth2/token"
AMADEUS_FLIGHT_OFFERS_PATH = "/v2/shopping/flight-offers"
AMADEUS_TOKEN_CACHE_KEY = "travel:amadeus:token"


def _parse_iso_duration_minutes(duration: str) -> int:
    """Parses ISO-8601 durations like 'PT5H30M' into whole minutes."""
    match = re.match(r"PT(?:(\d+)H)?(?:(\d+)M)?", duration or "")
    if not match:
        return 0
    hours = int(match.group(1) or 0)
    minutes = int(match.group(2) or 0)
    return hours * 60 + minutes


class FlightsService:
    def __init__(self):
        self._flights: List[dict] = []
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                self._flights = json.load(f)
        except Exception as e:
            logger.error(f"Failed to load synthetic flight data: {e}")

    def _resolve_airport(self, location: str) -> Optional[str]:
        key = location.strip().lower()
        if key in CITY_TO_AIRPORT:
            return CITY_TO_AIRPORT[key]
        upper = location.strip().upper()
        return upper if len(upper) == 3 else None

    async def _get_amadeus_token(self) -> Optional[str]:
        cached = await redis_service.get(AMADEUS_TOKEN_CACHE_KEY)
        if cached:
            return cached

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.post(
                    f"{settings.AMADEUS_BASE_URL}{AMADEUS_TOKEN_PATH}",
                    data={
                        "grant_type": "client_credentials",
                        "client_id": settings.AMADEUS_API_KEY,
                        "client_secret": settings.AMADEUS_API_SECRET,
                    },
                )
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"Amadeus auth error: {e}")
            return None

        token = data.get("access_token")
        if not token:
            return None
        expires_in = int(data.get("expires_in", 1800))
        await redis_service.set(AMADEUS_TOKEN_CACHE_KEY, token, expire=max(expires_in - 60, 60))
        return token

    async def _search_amadeus(
        self, origin_code: str, destination_code: str, departure_date: date, max_price: Optional[float]
    ) -> List[FlightResult]:
        token = await self._get_amadeus_token()
        if not token:
            return []

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                response = await client.get(
                    f"{settings.AMADEUS_BASE_URL}{AMADEUS_FLIGHT_OFFERS_PATH}",
                    params={
                        "originLocationCode": origin_code,
                        "destinationLocationCode": destination_code,
                        "departureDate": departure_date.isoformat(),
                        "adults": 1,
                        "max": 10,
                        "currencyCode": "USD",
                    },
                    headers={"Authorization": f"Bearer {token}"},
                )
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"Amadeus flight search error {origin_code}->{destination_code}: {e}")
            return []

        results: List[FlightResult] = []
        for offer in data.get("data") or []:
            try:
                itinerary = offer["itineraries"][0]
                segments = itinerary["segments"]
                first_seg, last_seg = segments[0], segments[-1]
                price = float(offer["price"]["total"])
            except (KeyError, IndexError, ValueError, TypeError) as e:
                logger.warning(f"Skipping malformed Amadeus offer: {e}")
                continue

            if max_price is not None and price > max_price:
                continue

            cabin = "economy"
            try:
                cabin = offer["travelerPricings"][0]["fareDetailsBySegment"][0]["cabin"].lower()
            except (KeyError, IndexError, TypeError):
                pass

            results.append(FlightResult(
                flight_id=offer.get("id", ""),
                airline=first_seg["carrierCode"],
                airline_code=first_seg["carrierCode"],
                flight_number=f"{first_seg['carrierCode']}{first_seg['number']}",
                origin_airport=first_seg["departure"]["iataCode"],
                destination_airport=last_seg["arrival"]["iataCode"],
                departure=datetime.fromisoformat(first_seg["departure"]["at"]),
                arrival=datetime.fromisoformat(last_seg["arrival"]["at"]),
                duration_minutes=_parse_iso_duration_minutes(itinerary.get("duration", "")),
                stops=len(segments) - 1,
                price_usd=price,
                cabin_class=cabin,
                seats_available=int(offer.get("numberOfBookableSeats", 0)),
                source="amadeus",
            ))

        return results

    def _search_synthetic(
        self, origin_code: Optional[str], destination_code: str, departure_date: date, max_price: Optional[float]
    ) -> List[FlightResult]:
        results: List[FlightResult] = []
        for flight in self._flights:
            if origin_code and flight["origin_airport"] != origin_code:
                continue
            if flight["destination_airport"] != destination_code:
                continue

            price = flight["price_usd"]
            if max_price is not None and price > max_price:
                continue

            dep_time = datetime.strptime(flight["departure_time"], "%H:%M").time()
            departure_dt = datetime.combine(departure_date, dep_time)
            arrival_dt = departure_dt + timedelta(minutes=flight["duration_minutes"])

            results.append(FlightResult(
                flight_id=flight["flight_id"],
                airline=flight["airline"],
                airline_code=flight["airline_code"],
                flight_number=flight["flight_number"],
                origin_airport=flight["origin_airport"],
                destination_airport=flight["destination_airport"],
                departure=departure_dt,
                arrival=arrival_dt,
                duration_minutes=flight["duration_minutes"],
                stops=flight["stops"],
                price_usd=price,
                cabin_class=flight["cabin_class"],
                seats_available=flight["seats_available"],
                source="synthetic",
            ))

        results.sort(key=lambda r: r.price_usd)
        return results

    async def search(
        self,
        destination: str,
        departure_date: date,
        origin: Optional[str] = None,
        max_price: Optional[float] = None,
    ) -> List[FlightResult]:
        origin_code = self._resolve_airport(origin) if origin else None
        destination_code = self._resolve_airport(destination)
        if not destination_code:
            return []

        if settings.AMADEUS_API_KEY and settings.AMADEUS_API_SECRET and origin_code:
            cache_key = f"travel:flights:amadeus:{origin_code}:{destination_code}:{departure_date}:{max_price}"
            cached = await redis_service.get(cache_key)
            if cached:
                return [FlightResult(**item) for item in json.loads(cached)]

            amadeus_results = await self._search_amadeus(origin_code, destination_code, departure_date, max_price)
            if amadeus_results:
                amadeus_results.sort(key=lambda r: r.price_usd)
                await redis_service.set(
                    cache_key,
                    json.dumps([r.model_dump(mode="json") for r in amadeus_results]),
                    expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS,
                )
                return amadeus_results
            # Amadeus returned nothing (route not in test dataset, or a transient error) -> fall through to synthetic

        return self._search_synthetic(origin_code, destination_code, departure_date, max_price)


flights_service = FlightsService()
