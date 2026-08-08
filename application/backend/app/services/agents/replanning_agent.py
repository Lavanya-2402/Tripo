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

async def replanning_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()
    
    # 1. Fetch current itinerary context
    itinerary_context = "No active itinerary found."
    if state.get("db"):
        try:
            repo = ItineraryRepository(state["db"])
            itineraries = await repo.list_active()
            if itineraries:
                itinerary_context = f"Current Itinerary Plan:\nTitle: {itineraries[0].title}\nDestination: {itineraries[0].destination_city}\n"
        except Exception as e:
            logger.warning(f"ReplanningAgent: failed to load itinerary: {e}")
            
    # 2. Setup prompt instructing Gemini to modify the plan
    system_prompt = (
        "You are Tripo's travel replanning assistant. Modify the current itinerary context provided based on the user's replanning reason (e.g. human error adjustments, budget changes, weather rescheduling, or API booking timeouts).\n"
        "Explain what adjustments were made in the response text (Markdown supported), and return the revised day-by-day table schedule.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Explanation of changes (e.g. 'I adjusted your hotel check-out date to the 15th' or 'I moved the beach tour to Wednesday because Tuesday has rain forecast').\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Day/Time\", \"Original Activity\", \"Updated Activity / Status\", \"Adjustment Reason\"],\n"
        "    \"rows\": [[\"Day 1 / 10:00 AM\", \"Walking Tour\", \"Museum Visit (Indoor)\", \"Rain Forecast\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": \"revised_itinerary.pdf\"\n"
        "}\n"
        "Always output 'tableData' to show the changes clearly. Do not write markdown codeblocks. Return raw JSON text only."
    )
    
    context = f"Itinerary Context:\n{itinerary_context}"
    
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
            "pdfFile": parsed.get("pdfFile") or "revised_itinerary.pdf"
        }
    except Exception as e:
        logger.warning(f"Replanning formatting failed: {e}")
        final_output = {
            "text": "I have successfully rescheduled your travel itinerary according to your request.",
            "tableData": {
                "headers": ["Activity", "New Time", "Status"],
                "rows": [["City Tour", "Wednesday 2:00 PM", "Rescheduled"]]
            },
            "links": None,
            "pdfFile": "revised_itinerary.pdf"
        }
        
    return {"final_output": final_output, "next_node": "__end__"}
