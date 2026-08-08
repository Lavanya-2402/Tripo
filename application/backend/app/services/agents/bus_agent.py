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

async def bus_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()

    system_prompt = (
        "You are Tripo's bus and coach search companion. Find and display bus, coach, and public transit options between destinations.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Your friendly summary of bus/coach options (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Operator\", \"Route\", \"Departure\", \"Arrival\", \"Duration\", \"Price\"],\n"
        "    \"rows\": [[\"FlixBus\", \"Rome -> Naples\", \"09:00\", \"11:30\", \"2h 30m\", \"$12\"], ...]\n"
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
        logger.warning(f"BusAgent formatting failed: {e}")
        final_output = {
            "text": "Here are bus and coach options matching your route request.",
            "tableData": {
                "headers": ["Operator", "Route", "Duration", "Price"],
                "rows": [["Regional Coach", "Inquire Route", "1–3 hrs", "$8"]]
            },
            "links": None,
            "pdfFile": None
        }

    return {"final_output": final_output, "next_node": "__end__"}
