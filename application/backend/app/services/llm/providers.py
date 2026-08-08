import logging
import time
from dataclasses import dataclass
from typing import Optional, Protocol, Sequence

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class LLMMessage:
    role: str  # "system" | "user" | "assistant"
    content: str


@dataclass
class LLMResult:
    text: str
    provider: str
    model: str
    prompt_tokens: int = 0
    completion_tokens: int = 0
    failover_used: bool = False
    latency_ms: float = 0.0


class ProviderUnavailable(RuntimeError):
    """Raised by a provider adapter when a request fails in a way that should be retried/failed-over."""


class LLMProvider(Protocol):
    name: str
    model: str

    async def generate(self, messages: Sequence[LLMMessage], **kwargs) -> LLMResult: ...
    async def health(self) -> bool: ...


class GeminiProvider:
    """Wraps google-genai. The SDK is imported lazily so the app can boot without
    the package installed/configured, matching this app's lazy-heavy-dep discipline
    elsewhere (e.g. attractions_service.py's optional OPENTRIPMAP_API_KEY)."""

    name = "gemini"

    def __init__(self, api_key: str, model: str = "gemini-2.5-flash"):
        self.model = model
        self._api_key = api_key
        self._client = None

    def _ensure_client(self):
        if self._client is None:
            from google import genai
            self._client = genai.Client(api_key=self._api_key)
        return self._client

    async def generate(self, messages: Sequence[LLMMessage], **kwargs) -> LLMResult:
        start = time.monotonic()
        try:
            client = self._ensure_client()
            system_parts = [m.content for m in messages if m.role == "system"]
            contents = "\n\n".join(m.content for m in messages if m.role != "system")

            response = await client.aio.models.generate_content(
                model=self.model,
                contents=contents,
                config={
                    "system_instruction": "\n".join(system_parts) if system_parts else None,
                    "temperature": kwargs.get("temperature", 0.4),
                    "max_output_tokens": kwargs.get("max_tokens", 1024),
                },
            )
        except Exception as e:
            raise ProviderUnavailable(f"Gemini request failed: {e}") from e

        text = getattr(response, "text", None) or ""
        usage = getattr(response, "usage_metadata", None)

        return LLMResult(
            text=text,
            provider=self.name,
            model=self.model,
            prompt_tokens=getattr(usage, "prompt_token_count", 0) if usage else 0,
            completion_tokens=getattr(usage, "candidates_token_count", 0) if usage else 0,
            latency_ms=(time.monotonic() - start) * 1000,
        )

    async def health(self) -> bool:
        try:
            self._ensure_client()
            return True
        except Exception as e:
            logger.warning(f"Gemini health check failed: {e}")
            return False
