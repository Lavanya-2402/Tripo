import json
import logging
from datetime import date, timedelta
from app.core.config import settings
from app.services.chat.providers import GeminiChatProvider, MockChatProvider
from app.services.agents.state import AgentState
from app.services.chat.guardrails import clean_output_format
from app.controllers.travel_search_controller import TravelSearchController
from app.repositories.travel.traveler_profile_repository import TravelerProfileRepository

logger = logging.getLogger(__name__)

def get_default_provider():
    if settings.GEMINI_API_KEY:
        return GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
    return MockChatProvider()

async def _fetch_weather_for_location(
    controller: TravelSearchController,
    location: str,
    start_d: date,
    end_d: date
) -> list:
    """Helper to fetch weather for a single location, returns list of dicts."""
    try:
        results = await controller.get_weather(location, start_d, end_d)
        return [r.model_dump(mode="json") for r in results]
    except Exception as e:
        logger.warning(f"WeatherAgent: failed to fetch weather for '{location}': {e}")
        return []

async def weather_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()

    # -----------------------------------------------------------------------
    # Step 1: Extract destination + dates from the user query via LLM
    # -----------------------------------------------------------------------
    extraction_prompt = (
        "Extract the origin city, destination city/cities, and target dates from the user's travel weather query.\n"
        "If the user only mentions one city, treat it as the destination and leave origin as null.\n"
        "You MUST respond ONLY with a JSON object of this format:\n"
        "{\n"
        "  \"origin\": \"city name or null\",\n"
        "  \"destinations\": [\"city name 1\", \"city name 2\"],\n"
        "  \"start_date\": \"YYYY-MM-DD\",\n"
        "  \"end_date\": \"YYYY-MM-DD\"\n"
        "}\n"
        "If dates are not specified, set start_date to today and end_date to 5 days from today.\n"
        "Today's date is: " + str(date.today())
    )

    extracted_origin = None
    destinations = ["Genoa"]
    start_d = date.today()
    end_d = date.today() + timedelta(days=5)

    try:
        raw_extract = await provider.generate_response(
            system_prompt=extraction_prompt,
            user_message=state["query"]
        )
        cleaned_extract = clean_output_format(raw_extract)
        parsed_extract = json.loads(cleaned_extract)
        extracted_origin = parsed_extract.get("origin") or None
        if parsed_extract.get("destinations"):
            destinations = parsed_extract["destinations"]
        if parsed_extract.get("start_date"):
            start_d = date.fromisoformat(parsed_extract["start_date"])
        if parsed_extract.get("end_date"):
            end_d = date.fromisoformat(parsed_extract["end_date"])
    except Exception as e:
        logger.warning(f"WeatherAgent: failed to extract location/dates: {e}")

    # -----------------------------------------------------------------------
    # Step 2: Check profile for home_airport as origin fallback
    # -----------------------------------------------------------------------
    profile_origin = None
    if state.get("db") and state.get("user_id") and not extracted_origin:
        try:
            profile_repo = TravelerProfileRepository(state["db"])
            profile = await profile_repo.get_by_user_id(state["user_id"])
            if profile and profile.home_airport:
                profile_origin = profile.home_airport
        except Exception as e:
            logger.warning(f"WeatherAgent: failed to load profile origin: {e}")

    # Resolve the final origin (explicit > profile home airport > None)
    origin_location = extracted_origin or profile_origin

    # -----------------------------------------------------------------------
    # Step 3: Fetch weather for origin + all destinations concurrently
    # -----------------------------------------------------------------------
    weather_sections = {}

    if state.get("db"):
        controller = TravelSearchController(state["db"])

        # Origin weather
        if origin_location:
            origin_weather = await _fetch_weather_for_location(controller, origin_location, start_d, end_d)
            if origin_weather:
                weather_sections[f"📍 Origin: {origin_location}"] = origin_weather
            else:
                weather_sections[f"📍 Origin: {origin_location}"] = []

        # Destination weather(s)
        for dest in destinations:
            dest_weather = await _fetch_weather_for_location(controller, dest, start_d, end_d)
            weather_sections[f"🏁 Destination: {dest}"] = dest_weather

    # -----------------------------------------------------------------------
    # Step 4: Format multi-location response with Gemini
    # -----------------------------------------------------------------------
    system_prompt = (
        "You are Tripo's comprehensive travel weather assistant. You have been given weather forecast data for "
        "both the traveler's origin city AND their destination(s).\n"
        "Your job is to:\n"
        "1. Summarize the weather at the origin first — flag any severe weather (storms, fog, snow) that could disrupt departure.\n"
        "2. Summarize the weather at each destination.\n"
        "3. Give an overall travel risk assessment: Is it safe to depart? Is the destination suitable?\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Multi-location weather narrative with travel risk assessment (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Location\", \"Role\", \"Date\", \"Max Temp\", \"Min Temp\", \"Precipitation\", \"Risk\"],\n"
        "    \"rows\": [[\"Mumbai\", \"Origin\", \"2026-08-15\", \"32°C\", \"27°C\", \"45mm\", \"⚠️ Heavy Rain\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "If origin data is missing, skip the origin row and note this. Do not write markdown codeblocks. Return raw JSON text only."
    )

    context_parts = [f"Dates: {start_d} to {end_d}\n"]
    for label, data in weather_sections.items():
        context_parts.append(f"\n{label}:\n{json.dumps(data) if data else 'No forecast data available'}")
    context = "\n".join(context_parts)

    try:
        raw_res = await provider.generate_response(
            system_prompt=system_prompt,
            user_message=state["query"],
            context=context,
            file=state.get("file")
        )
        cleaned = clean_output_format(raw_res)
        parsed = json.loads(cleaned)
        final_output = {
            "text": parsed.get("text") or cleaned,
            "tableData": parsed.get("tableData"),
            "links": None,
            "pdfFile": None
        }
    except Exception as e:
        logger.warning(f"WeatherAgent: summary formatting failed: {e}")
        all_locations = ([origin_location] if origin_location else []) + destinations
        final_output = {
            "text": f"Here is the weather forecast for your journey: **{' → '.join(all_locations)}** from {start_d} to {end_d}.",
            "tableData": {
                "headers": ["Location", "Role", "Forecast"],
                "rows": (
                    [[origin_location, "Origin", "Forecast unavailable"]] if origin_location else []
                ) + [[d, "Destination", "Forecast unavailable"] for d in destinations]
            },
            "links": None,
            "pdfFile": None
        }

    return {"final_output": final_output, "next_node": "__end__"}
