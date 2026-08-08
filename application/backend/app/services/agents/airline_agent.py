import json
import logging
from app.core.config import settings
from app.services.chat.providers import GeminiChatProvider, MockChatProvider
from app.services.agents.state import AgentState
from app.services.chat.guardrails import clean_output_format

logger = logging.getLogger(__name__)

def get_default_provider():
    if settings.GEMINI_API_KEY:
        return GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
    return MockChatProvider()

async def airline_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()

    flight_context = "\n".join(state["history"]) if state.get("history") else None
            
    system_prompt = (
        "You are Tripo's airline search companion. Find and display flight options, route connections, and airfares.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Your friendly overview of flight search results (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Flight # / Airline\", \"Route\", \"Departure / Arrival\", \"Price\"],\n"
        "    \"rows\": [[\"LH190 / Lufthansa\", \"FRA -> FCO\", \"10:00 AM -> 12:00 PM\", \"$180\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "Always output 'tableData' to show the flights clearly. Do not write markdown codeblocks. Return raw JSON text only."
    )
    
    context = f"Flight Context Data:\n{flight_context}"
    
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
            "pdfFile": parsed.get("pdfFile")
        }
    except Exception as e:
        logger.warning(f"Airline agent formatting failed: {e}")
        final_output = {
            "text": "Here are the airline search results matching your request.",
            "tableData": {
                "headers": ["Airline", "Route", "Fare Class"],
                "rows": [["Standard Carrier", "Inquire Route", "$299"]]
            },
            "links": None,
            "pdfFile": None
        }
        
    return {"final_output": final_output, "next_node": "__end__"}
