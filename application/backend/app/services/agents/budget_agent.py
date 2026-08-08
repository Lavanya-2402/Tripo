import json
import logging
from app.core.config import settings
from app.services.chat.providers import GeminiChatProvider, MockChatProvider
from app.services.agents.state import AgentState
from app.services.chat.guardrails import clean_output_format
from app.repositories.travel.itinerary_repository import ItineraryRepository
from app.repositories.travel.booking_repository import BookingRepository

logger = logging.getLogger(__name__)

def get_default_provider():
    if settings.GEMINI_API_KEY:
        return GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
    return MockChatProvider()

async def budget_agent_node(state: AgentState) -> dict:
    """
    Aggregates costs from confirmed bookings and active itinerary items.
    Checks totals against the traveler's daily budget to alert on overruns
    and suggest cost-saving alternatives.
    """
    provider = get_default_provider()

    # Aggregate booking costs from DB
    booking_summary = []
    total_cost = 0.0

    if state.get("db"):
        try:
            booking_repo = BookingRepository(state["db"])
            if state.get("user_id"):
                bookings = await booking_repo.list_by_user(state["user_id"])
            else:
                bookings = []
            for b in bookings:
                cost = float(b.total_price or 0)
                total_cost += cost
                booking_summary.append({
                    "item": getattr(b, 'booking_type', 'Booking'),
                    "details": getattr(b, 'booking_reference', b.id),
                    "cost": f"${cost:.2f}"
                })
        except Exception as e:
            logger.warning(f"BudgetAgent: failed to load bookings: {e}")

    cost_context = (
        f"Current Trip Bookings:\n" +
        "\n".join([f"- {b['item']} ({b['details']}): {b['cost']}" for b in booking_summary])
        if booking_summary else "No confirmed bookings found."
    )
    cost_context += f"\n\nTotal Confirmed Spend: ${total_cost:.2f} USD"

    system_prompt = (
        "You are Tripo's budget tracking assistant. Analyze the traveler's confirmed bookings and total spending.\n"
        "Compare the total against their daily/trip budget, flag any overruns, and suggest areas where savings can be made.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"A clear budget summary with advice (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Category\", \"Details\", \"Cost\", \"Status\"],\n"
        "    \"rows\": [[\"Flight\", \"FRA -> FCO, 2 pax\", \"$360\", \"✅ Within Budget\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "Always output 'tableData' to show the full cost breakdown. Do not write markdown codeblocks. Return raw JSON text only."
    )

    context = cost_context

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
        logger.warning(f"BudgetAgent formatting failed: {e}")
        final_output = {
            "text": f"Your current confirmed trip spend is **${total_cost:.2f} USD**.",
            "tableData": {
                "headers": ["Category", "Cost", "Status"],
                "rows": [[item["item"], item["cost"], "Confirmed"] for item in booking_summary]
            } if booking_summary else None,
            "links": None,
            "pdfFile": None
        }

    return {"final_output": final_output, "next_node": "__end__"}
