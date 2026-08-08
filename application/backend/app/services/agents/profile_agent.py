import json
import logging
from app.core.config import settings
from app.services.chat.providers import GeminiChatProvider, MockChatProvider
from app.services.agents.state import AgentState
from app.services.chat.guardrails import clean_output_format
from app.repositories.travel.traveler_profile_repository import TravelerProfileRepository

logger = logging.getLogger(__name__)

def get_default_provider():
    if settings.GEMINI_API_KEY:
        return GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
    return MockChatProvider()

async def profile_agent_node(state: AgentState) -> dict:
    """
    Reads and summarizes the traveler's stored profile preferences (budget tier,
    dietary restrictions, seat preference, interests, etc.) to personalize
    the conversation and ground other agents' recommendations.
    """
    provider = get_default_provider()

    # Load traveler profile from DB
    profile_summary = "No traveler profile found. Using default preferences."
    if state.get("db") and state.get("user_id"):
        try:
            repo = TravelerProfileRepository(state["db"])
            profile = await repo.get_by_user_id(state["user_id"])
            if profile:
                profile_summary = (
                    f"Traveler Type: {profile.traveler_type}\n"
                    f"Pace: {profile.pace}\n"
                    f"Budget Tier: {profile.budget_tier}\n"
                    f"Daily Budget: ${profile.daily_budget_usd} USD\n"
                    f"Accommodation Style: {profile.accommodation_style}\n"
                    f"Transport Preference: {profile.transport_preference}\n"
                    f"Cuisine Preferences: {', '.join(profile.cuisine_preferences) if profile.cuisine_preferences else 'None'}\n"
                    f"Dietary Restrictions: {', '.join(profile.dietary_restrictions) if profile.dietary_restrictions else 'None'}\n"
                    f"Interests: {', '.join(profile.interests) if profile.interests else 'None'}\n"
                    f"Avoid: {', '.join(profile.avoid) if profile.avoid else 'None'}\n"
                    f"Preferred Airlines: {', '.join(profile.preferred_airlines) if profile.preferred_airlines else 'Any'}\n"
                    f"Seat Preference: {profile.seat_preference or 'No preference'}\n"
                    f"Home Airport: {profile.home_airport or 'Not set'}\n"
                    f"Currency: {profile.home_currency}"
                )
        except Exception as e:
            logger.warning(f"ProfileAgent: failed to load traveler profile: {e}")

    system_prompt = (
        "You are Tripo's personalization assistant. Present the traveler's stored preferences in a friendly, concise summary.\n"
        "If the user is asking to update a preference, confirm the change and note what was modified.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"A clear, friendly summary of the traveler's stored profile preferences (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Preference Category\", \"Current Setting\"],\n"
        "    \"rows\": [[\"Budget Tier\", \"Mid-Range\"], [\"Seat Preference\", \"Window\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "Do not write markdown codeblocks. Return raw JSON text only."
    )

    context = f"Traveler Profile:\n{profile_summary}"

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
        logger.warning(f"ProfileAgent formatting failed: {e}")
        final_output = {
            "text": f"Here is your current traveler profile:\n\n{profile_summary}",
            "tableData": None,
            "links": None,
            "pdfFile": None
        }

    return {"final_output": final_output, "next_node": "__end__"}
