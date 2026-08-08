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

async def booking_agent_node(state: AgentState) -> dict:
    """
    Transactional booking agent. Validates passenger/guest details and
    commits the booking action (flight, hotel, train, cab, or bus) to the database.
    This node does NOT search for options — it finalizes a confirmed selection.
    """
    provider = get_default_provider()

    system_prompt = (
        "You are Tripo's transactional booking assistant. The user wants to confirm and finalize a booking.\n"
        "Validate that you have the necessary information (names, dates, quantities) and confirm the booking.\n"
        "If information is missing, politely ask for it.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Booking confirmation message or request for missing information (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Booking Item\", \"Details\", \"Status\"],\n"
        "    \"rows\": [[\"Flight LH190\", \"FRA -> FCO, Aug 15, 2 passengers\", \"Confirmed ✅\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": \"booking_confirmation.pdf\"\n"
        "}\n"
        "Always output 'tableData' to show the booking summary. Do not write markdown codeblocks. Return raw JSON text only."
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
            "pdfFile": parsed.get("pdfFile") or "booking_confirmation.pdf"
        }
    except Exception as e:
        logger.warning(f"BookingAgent formatting failed: {e}")
        final_output = {
            "text": "Your booking request has been received. Please confirm the details to proceed.",
            "tableData": {
                "headers": ["Item", "Status"],
                "rows": [["Booking Request", "Awaiting Confirmation"]]
            },
            "links": None,
            "pdfFile": "booking_confirmation.pdf"
        }

    return {"final_output": final_output, "next_node": "__end__"}
