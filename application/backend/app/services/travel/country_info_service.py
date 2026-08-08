import asyncio
import json
import logging
from typing import Optional
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.schemas.travel.search import CountryInfoResponse

logger = logging.getLogger(__name__)

# restcountries.com's v3.1 API was retired (redirects to a deprecated legacy dump as of
# 2026), so country metadata is assembled from two still-live, keyless APIs instead:
# Nager.Date (already used for holidays) for region info, and countriesnow.space for
# capital/currency. Neither alone covers everything CountryInfoResponse asks for, so
# fields with no reliable free source (subregion, languages, timezones) are left empty.
NAGER_COUNTRY_INFO_URL = "https://date.nager.at/api/v3/CountryInfo"
COUNTRIESNOW_ISO_URL = "https://countriesnow.space/api/v0.1/countries/iso"
COUNTRIESNOW_CAPITAL_URL = "https://countriesnow.space/api/v0.1/countries/capital"
COUNTRIESNOW_CURRENCY_URL = "https://countriesnow.space/api/v0.1/countries/currency"
EMERGENCY_NUMBER_URL = "https://emergencynumberapi.com/api/country"


class CountryInfoService:
    async def get_country_info(self, country: str) -> Optional[CountryInfoResponse]:
        query = country.strip()
        cache_key = f"travel:country:{query.lower()}"
        cached = await redis_service.get(cache_key)
        if cached:
            return CountryInfoResponse(**json.loads(cached))

        try:
            async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as client:
                name, code = await self._resolve_name_and_code(client, query)
                if not code:
                    return None

                nager_info, capital, currency, emergency_numbers = await asyncio.gather(
                    self._fetch_nager_info(client, code),
                    self._fetch_capital(client, name),
                    self._fetch_currency(client, name),
                    self._fetch_emergency_numbers(client, code),
                )
        except Exception as e:
            logger.error(f"Country info lookup error for '{country}': {e}")
            return None

        result = CountryInfoResponse(
            name=(nager_info or {}).get("commonName") or name,
            country_code=code,
            region=(nager_info or {}).get("region", ""),
            subregion="",
            capital=capital,
            currencies=[currency] if currency else [],
            languages=[],
            emergency_numbers=emergency_numbers,
            timezones=[],
        )

        await redis_service.set(
            cache_key,
            json.dumps(result.model_dump(mode="json")),
            expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS,
        )
        return result

    async def _resolve_name_and_code(self, client: httpx.AsyncClient, query: str) -> tuple[str, str]:
        if len(query) == 2:
            info = await self._fetch_nager_info(client, query.upper())
            return (info or {}).get("commonName", query), query.upper()

        try:
            response = await client.post(COUNTRIESNOW_ISO_URL, json={"country": query})
            if response.status_code != 200:
                return query, ""
            data = (response.json() or {}).get("data") or {}
            return data.get("name", query), data.get("Iso2", "")
        except Exception as e:
            logger.warning(f"countriesnow.space ISO lookup failed for '{query}': {e}")
            return query, ""

    async def _fetch_nager_info(self, client: httpx.AsyncClient, code: str) -> Optional[dict]:
        try:
            response = await client.get(f"{NAGER_COUNTRY_INFO_URL}/{code}")
            response.raise_for_status()
            return response.json()
        except Exception as e:
            logger.warning(f"Nager.Date CountryInfo lookup failed for '{code}': {e}")
            return None

    async def _fetch_capital(self, client: httpx.AsyncClient, name: str) -> Optional[str]:
        try:
            response = await client.post(COUNTRIESNOW_CAPITAL_URL, json={"country": name})
            if response.status_code != 200:
                return None
            return ((response.json() or {}).get("data") or {}).get("capital")
        except Exception as e:
            logger.warning(f"countriesnow.space capital lookup failed for '{name}': {e}")
            return None

    async def _fetch_currency(self, client: httpx.AsyncClient, name: str) -> Optional[str]:
        try:
            response = await client.post(COUNTRIESNOW_CURRENCY_URL, json={"country": name})
            if response.status_code != 200:
                return None
            return ((response.json() or {}).get("data") or {}).get("currency")
        except Exception as e:
            logger.warning(f"countriesnow.space currency lookup failed for '{name}': {e}")
            return None

    async def _fetch_emergency_numbers(self, client: httpx.AsyncClient, code: str) -> dict:
        emergency_numbers: dict = {}
        try:
            response = await client.get(f"{EMERGENCY_NUMBER_URL}/{code}")
            response.raise_for_status()
            edata = (response.json() or {}).get("data") or {}
            for service in ("police", "ambulance", "fire"):
                numbers = (edata.get(service) or {}).get("all") or []
                if numbers:
                    emergency_numbers[service] = numbers
        except Exception as e:
            logger.warning(f"Emergency number lookup failed for '{code}': {e}")
        return emergency_numbers


country_info_service = CountryInfoService()
