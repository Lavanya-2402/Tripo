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

async def cab_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()

    system_prompt = (
        "You are Tripo's cab and taxi search companion. Find and display cab, taxi, and rideshare options for airport pickups, hotel transfers, and city travel.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Your friendly summary of taxi/cab options (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Provider / Service\", \"Vehicle Type\", \"Pickup -> Dropoff\", \"Est. Duration\", \"Est. Fare\"],\n"
        "    \"rows\": [[\"Uber Comfort\", \"Sedan\", \"Airport -> Hotel Rome\", \"35 min\", \"$22\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "Always output 'tableData' to display options clearly. Do not write markdown codeblocks. Return raw JSON text only."
    )

    context = "\n".join(state["history"]) if state.get("history") else None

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
        logger.warning(f"CabAgent formatting failed: {e}")
        final_output = {
            "text": "Here are cab and taxi options matching your route request.",
            "tableData": {
                "headers": ["Provider", "Vehicle Type", "Est. Fare"],
                "rows": [["Local Taxi", "Sedan", "$15–$30"]]
            },
            "links": None,
            "pdfFile": None
        }

    return {"final_output": final_output, "next_node": "__end__"}
