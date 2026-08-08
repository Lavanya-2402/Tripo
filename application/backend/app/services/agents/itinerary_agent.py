import json
import logging
from app.core.config import settings
from app.services.chat.providers import GeminiChatProvider, MockChatProvider
from app.services.agents.state import AgentState
from app.services.chat.guardrails import clean_output_format
from app.repositories.travel.itinerary_repository import ItineraryRepository

logger = logging.getLogger(__name__)

def get_default_provider():
    if settings.GEMINI_API_KEY:
        return GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
    return MockChatProvider()

async def itinerary_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()
    
    # Check if there is any user itinerary in the DB to fetch as context
    itinerary_context = ""
    if state.get("db"):
        try:
            repo = ItineraryRepository(state["db"])
            # Fetch active or list of itineraries
            itineraries = await repo.list_active()
            if itineraries:
                itinerary_context = "Active itineraries:\n" + "\n".join(
                    [f"- Trip: {it.title} (Destination: {it.destination_city})" for it in itineraries]
                )
        except Exception as e:
            logger.warning(f"ItineraryAgent: failed to read itineraries: {e}")
            
    system_prompt = (
        "You are Tripo's itinerary planner agent. Help the user plan, view, or organize their itinerary.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"A friendly explanation of the proposed itinerary or adjustments (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Day/Time\", \"Activity\", \"Location\", \"Notes\"],\n"
        "    \"rows\": [[\"Day 1 / 10:00 AM\", \"Sightseeing\", \"Downtown\", \"Wear walking shoes\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": \"itinerary_details.pdf\"\n"
        "}\n"
        "Always output 'tableData' to show the schedule clearly. Do not write markdown codeblocks. Return raw JSON text only."
    )
    
    context = f"Database itinerary context: {itinerary_context}"
    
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
            "links": parsed.get("links"),
            "pdfFile": parsed.get("pdfFile") or "itinerary_details.pdf"
        }
    except Exception as e:
        logger.warning(f"Itinerary formatting failed: {e}")
        final_output = {
            "text": "Here is your travel itinerary plan.",
            "tableData": {
                "headers": ["Time", "Activity"],
                "rows": [["Morning", "Arrival"], ["Afternoon", "City Tour"]]
            },
            "links": None,
            "pdfFile": "itinerary_details.pdf"
        }
        
    return {"final_output": final_output, "next_node": "__end__"}
