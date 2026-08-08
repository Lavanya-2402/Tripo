import asyncio
import hashlib
import json
import logging
import time
from dataclasses import asdict
from typing import Optional, Sequence
from app.services.llm.providers import LLMMessage, LLMProvider, LLMResult, ProviderUnavailable
from app.services.chat.reference.rag_cache import RagCache

logger = logging.getLogger(__name__)


class ResilientLLMRouter:
    """Cache lookup -> retry with backoff -> circuit breaker -> graceful degradation.
    No local/offline provider is assumed available; when the primary provider is
    unset or exhausted, generate() returns a clearly-flagged empty result
    (failover_used=True) instead of raising, so callers can degrade the
    conversation gracefully rather than 500."""

    def __init__(
        self,
        provider: Optional[LLMProvider],
        *,
        max_retries: int = 2,
        circuit_seconds: int = 30,
        cache: Optional[RagCache] = None,
        route_name: str = "general",
    ):
        self.provider = provider
        self.max_retries = max_retries
        self.circuit_seconds = circuit_seconds
        self.cache = cache
        self.route_name = route_name
        self._circuit_open_until: float = 0.0

    def _cache_key(self, messages: Sequence[LLMMessage], kwargs: dict) -> str:
        payload = json.dumps({
            "route": self.route_name,
            "model": self.provider.model if self.provider else "none",
            "messages": [(m.role, m.content) for m in messages],
            "kwargs": {k: v for k, v in kwargs.items() if isinstance(v, (str, int, float, bool))},
        }, sort_keys=True)
        return "llm:" + hashlib.sha256(payload.encode()).hexdigest()

    def _unavailable_result(self) -> LLMResult:
        return LLMResult(
            text="",
            provider=self.provider.name if self.provider else "none",
            model=self.provider.model if self.provider else "none",
            failover_used=True,
        )

    async def generate(self, messages: Sequence[LLMMessage], **kwargs) -> LLMResult:
        if self.provider is None:
            logger.warning(f"No LLM provider configured for route={self.route_name}")
            return self._unavailable_result()

        cache_key = self._cache_key(messages, kwargs) if self.cache else None
        if cache_key:
            cached = await self.cache.get(cache_key)
            if cached:
                return LLMResult(**json.loads(cached))

        if time.monotonic() < self._circuit_open_until:
            logger.warning(f"LLM circuit open for route={self.route_name}")
            return self._unavailable_result()

        last_error: Optional[Exception] = None
        for attempt in range(self.max_retries + 1):
            try:
                result = await self.provider.generate(messages, **kwargs)
                if cache_key:
                    await self.cache.set(cache_key, json.dumps(asdict(result)), expire=3600)
                return result
            except ProviderUnavailable as e:
                last_error = e
                if attempt < self.max_retries:
                    await asyncio.sleep(min(0.25 * (2 ** attempt), 2.0))

        self._circuit_open_until = time.monotonic() + self.circuit_seconds
        logger.error(f"LLM provider exhausted retries for route={self.route_name}: {last_error}")
        return self._unavailable_result()

    async def health(self) -> bool:
        if self.provider is None:
            return False
        return await self.provider.health()
