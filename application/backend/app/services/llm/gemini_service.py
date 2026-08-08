import logging
from typing import List, Optional
from pydantic import BaseModel, Field
from google import genai
from google.genai import types
from app.core.config import settings
from app.services.llm import travel_tools

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are Tripo's travel planning assistant. Use the available tools to research real "
    "flights, hotels, activities, weather, and practical/safety info for the traveler's trip "
    "before answering. Call as many tools as you need, then stop."
)

FINAL_INSTRUCTION = (
    "Using only the information you already gathered via tool calls, produce the final "
    "day-by-day itinerary. Include one flight item (day 1, morning), a hotel check-in item "
    "and (for multi-day trips) a check-out item, and activity items spread across the trip's "
    "days and time slots (morning/afternoon/evening), respecting the traveler's budget, "
    "interests, and pace. Also give a short natural-language explanation of your choices."
)


class ItineraryItemDraft(BaseModel):
    day: int = Field(ge=1)
    time_slot: str
    category: str
    title: str
    description: str = ""
    location: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    price_usd: float = 0


class GeminiItineraryResult(BaseModel):
    items: List[ItineraryItemDraft]
    reasoning: str


class GeminiAgentError(Exception):
    pass


class GeminiService:
    def __init__(self):
        self._client: Optional[genai.Client] = None

    @property
    def client(self) -> genai.Client:
        if self._client is None:
            if not settings.GEMINI_API_KEY:
                raise GeminiAgentError("GEMINI_API_KEY is not configured")
            self._client = genai.Client(api_key=settings.GEMINI_API_KEY)
        return self._client

    async def generate_itinerary(self, prompt: str) -> GeminiItineraryResult:
        try:
            # Chat session + plain async callables as tools gives us the SDK's automatic
            # function-calling: it drives the tool-call round-trips internally, so no manual
            # request/response loop is needed here.
            chat = self.client.aio.chats.create(
                model=settings.GEMINI_MODEL,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    tools=travel_tools.ALL_TOOLS,
                ),
            )
            await chat.send_message(prompt)
            final_response = await chat.send_message(
                FINAL_INSTRUCTION,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    response_mime_type="application/json",
                    response_schema=GeminiItineraryResult,
                ),
            )
        except Exception as e:
            raise GeminiAgentError(f"Gemini itinerary generation failed: {e}") from e

        parsed = getattr(final_response, "parsed", None)
        if not isinstance(parsed, GeminiItineraryResult):
            raise GeminiAgentError("Gemini did not return a valid structured itinerary")
        return parsed


gemini_service = GeminiService()
