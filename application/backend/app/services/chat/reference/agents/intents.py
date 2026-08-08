from typing import List

CONFIRM_KEYWORDS = {"yes", "confirm", "book it", "go ahead", "proceed", "sounds good", "do it", "confirmed"}
INTENT_KEYWORDS = {
    "weather": ["weather", "rain", "forecast", "temperature", "climate", "pack"],
    "flights": ["flight", "fly", "airline", "airport"],
    "hotels": ["hotel", "stay", "accommodation", "room", "check in", "check-in"],
    "activities": ["activity", "activities", "attraction", "do", "see", "visit", "museum", "tour"],
    "reviews": ["review", "recommend", "worth it", "should i", "best time", "tip", "advice"],
    "book": ["book", "reserve", "purchase"],
}

# Maps a "book <thing>" request to the itinerary_item category it should draft-book.
BOOK_TARGET_BY_INTENT = {
    "flights": "flight",
    "hotels": "hotel_checkin",
    "activities": "activity",
}


def detect_intents(query: str) -> List[str]:
    lowered = query.lower()
    intents = [name for name, keywords in INTENT_KEYWORDS.items() if any(k in lowered for k in keywords)]
    return intents or ["reviews"]


def detect_confirmation(query: str) -> bool:
    lowered = query.lower().strip()
    return any(kw in lowered for kw in CONFIRM_KEYWORDS)
