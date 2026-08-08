import json
import logging
from datetime import date, timedelta
from app.core.config import settings
from app.services.chat.providers import GeminiChatProvider, MockChatProvider
from app.services.agents.state import AgentState
from app.services.chat.guardrails import clean_output_format
from app.repositories.travel.traveler_profile_repository import TravelerProfileRepository
from app.repositories.travel.itinerary_repository import ItineraryRepository
from app.controllers.travel_search_controller import TravelSearchController

logger = logging.getLogger(__name__)

def get_default_provider():
    if settings.GEMINI_API_KEY:
        return GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
    return MockChatProvider()

async def packing_advisory_agent_node(state: AgentState) -> dict:
    """
    Synthesizes traveler profile (interests, dietary, accessibility),
    active itinerary (destination, activities), and weather forecast to
    generate a personalized, day-tagged packing list.
    """
    provider = get_default_provider()

    # -----------------------------------------------------------------------
    # Step 1: Load traveler profile preferences
    # -----------------------------------------------------------------------
    profile_context = "No traveler profile found. Using generic packing advice."
    if state.get("db") and state.get("user_id"):
        try:
            profile_repo = TravelerProfileRepository(state["db"])
            profile = await profile_repo.get_by_user_id(state["user_id"])
            if profile:
                profile_context = (
                    f"Traveler Type: {profile.traveler_type}\n"
                    f"Pace: {profile.pace}\n"
                    f"Budget Tier: {profile.budget_tier}\n"
                    f"Interests: {', '.join(profile.interests) if profile.interests else 'General sightseeing'}\n"
                    f"Dietary Restrictions: {', '.join(profile.dietary_restrictions) if profile.dietary_restrictions else 'None'}\n"
                    f"Accessibility Needs: {', '.join(profile.accessibility_needs) if profile.accessibility_needs else 'None'}\n"
                    f"Accommodation Style: {profile.accommodation_style}\n"
                    f"Transport Preference: {profile.transport_preference}"
                )
        except Exception as e:
            logger.warning(f"PackingAdvisoryAgent: failed to load profile: {e}")

    # -----------------------------------------------------------------------
    # Step 2: Load active itinerary for destination + planned activities
    # -----------------------------------------------------------------------
    itinerary_context = "No active itinerary found."
    destination = None
    if state.get("db"):
        try:
            itinerary_repo = ItineraryRepository(state["db"])
            itineraries = await itinerary_repo.list_active()
            if itineraries:
                itin = itineraries[0]
                destination = getattr(itin, 'destination_city', None)
                items_text = ""
                if hasattr(itin, 'items') and itin.items:
                    items_text = "\n".join([
                        f"  - Day {getattr(item, 'day_number', '?')}: {getattr(item, 'activity_name', 'Activity')} at {getattr(item, 'location', 'TBD')}"
                        for item in itin.items
                    ])
                itinerary_context = (
                    f"Trip Title: {itin.title}\n"
                    f"Destination: {itin.destination_city}\n"
                    f"Start Date: {itin.start_date}\n"
                    f"End Date: {itin.end_date}\n"
                    f"Planned Activities:\n{items_text or '  No detailed activities found'}"
                )
        except Exception as e:
            logger.warning(f"PackingAdvisoryAgent: failed to load itinerary: {e}")

    # -----------------------------------------------------------------------
    # Step 3: Fetch weather for the destination
    # -----------------------------------------------------------------------
    weather_context = "No weather forecast available."
    if state.get("db") and destination:
        try:
            controller = TravelSearchController(state["db"])
            start_d = date.today()
            end_d = date.today() + timedelta(days=7)
            results = await controller.get_weather(destination, start_d, end_d)
            if results:
                weather_data = [r.model_dump(mode="json") for r in results]
                weather_context = (
                    f"Weather Forecast for {destination} ({start_d} to {end_d}):\n"
                    + json.dumps(weather_data, indent=2)
                )
        except Exception as e:
            logger.warning(f"PackingAdvisoryAgent: failed to fetch weather: {e}")

    # -----------------------------------------------------------------------
    # Step 4: Synthesize packing list using Gemini
    # -----------------------------------------------------------------------
    system_prompt = (
        "You are Tripo's expert packing advisor. Generate a highly personalized, categorized packing list for the traveler.\n\n"
        "Use ALL THREE data sources provided in context:\n"
        "1. **Traveler Profile**: Tailor items to their interests (hiking gear for hikers, snorkel kit for beach lovers, formal wear for business travelers), dietary needs, and accessibility requirements.\n"
        "2. **Active Itinerary**: Note specific activities and locations — religious sites require conservative clothing, outdoor treks need hiking boots, water sports need rash guards.\n"
        "3. **Weather Forecast**: Day-tag items based on forecast — pack a rain jacket only for rainy days, sunscreen and hats for sunny days.\n\n"
        "Also include destination-specific essentials: power adapters, local currency tips, health advisories.\n\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"A friendly, narrative packing summary with key highlights and tips (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Category\", \"Item\", \"Qty / Notes\", \"Day Relevance\"],\n"
        "    \"rows\": [\n"
        "      [\"Clothing\", \"Waterproof jacket\", \"1\", \"Days 1-2 (Rain forecast)\"],\n"
        "      [\"Clothing\", \"Light linen shirt\", \"3-4\", \"Days 3-5 (Sunny)\"],\n"
        "      [\"Activity Gear\", \"Hiking boots\", \"1 pair\", \"Day 3 - Trail hike\"],\n"
        "      [\"Religious Site\", \"Scarf / Shawl\", \"1\", \"Day 4 - Temple visit\"],\n"
        "      [\"Documents\", \"Booking confirmations (printed)\", \"1 set\", \"All days\"],\n"
        "      [\"Health\", \"Sunscreen SPF 50+\", \"1 bottle\", \"Days 3-5 (UV high)\"]\n"
        "    ]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": \"packing_list.pdf\"\n"
        "}\n"
        "Always output 'tableData' with detailed, actionable packing rows. Do not write markdown codeblocks. Return raw JSON text only."
    )

    context = (
        f"=== TRAVELER PROFILE ===\n{profile_context}\n\n"
        f"=== ACTIVE ITINERARY ===\n{itinerary_context}\n\n"
        f"=== WEATHER FORECAST ===\n{weather_context}"
    )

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
            "pdfFile": parsed.get("pdfFile") or "packing_list.pdf"
        }
    except Exception as e:
        logger.warning(f"PackingAdvisoryAgent: formatting failed: {e}")
        final_output = {
            "text": "Here is a general packing list based on your trip profile and weather forecast.",
            "tableData": {
                "headers": ["Category", "Item", "Qty / Notes", "Day Relevance"],
                "rows": [
                    ["Clothing", "Versatile layers", "3-4", "All days"],
                    ["Documents", "Booking confirmations", "1 set", "All days"],
                    ["Health", "Sunscreen SPF 30+", "1 bottle", "Sunny days"],
                    ["Essentials", "Travel adapter", "1", "All days"]
                ]
            },
            "links": None,
            "pdfFile": "packing_list.pdf"
        }

    return {"final_output": final_output, "next_node": "__end__"}
