import logging
from typing import Optional
import httpx
from app.core.config import settings
from app.services.cache.redis_service import redis_service
from app.schemas.travel.search import CurrencyConvertResponse

logger = logging.getLogger(__name__)

FRANKFURTER_URL = "https://api.frankfurter.dev/v1/latest"


class CurrencyService:
    async def _get_rate(self, from_currency: str, to_currency: str) -> Optional[float]:
        from_currency = from_currency.upper()
        to_currency = to_currency.upper()
        if from_currency == to_currency:
            return 1.0

        cache_key = f"travel:fx:{from_currency}:{to_currency}"
        cached = await redis_service.get(cache_key)
        if cached:
            return float(cached)

        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.get(FRANKFURTER_URL, params={"from": from_currency, "to": to_currency})
                response.raise_for_status()
                data = response.json()
        except Exception as e:
            logger.error(f"Frankfurter rate error {from_currency}->{to_currency}: {e}")
            return None

        rate = (data.get("rates") or {}).get(to_currency)
        if rate is None:
            return None

        await redis_service.set(cache_key, str(rate), expire=settings.TRAVEL_SEARCH_CACHE_TTL_SECONDS)
        return rate

    async def convert(self, amount: float, from_currency: str, to_currency: str) -> Optional[CurrencyConvertResponse]:
        rate = await self._get_rate(from_currency, to_currency)
        if rate is None:
            return None
        return CurrencyConvertResponse(
            amount=amount,
            from_currency=from_currency.upper(),
            to_currency=to_currency.upper(),
            converted_amount=round(amount * rate, 2),
            rate=rate,
        )


currency_service = CurrencyService()
