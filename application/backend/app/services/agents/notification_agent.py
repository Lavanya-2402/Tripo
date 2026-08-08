import json
import logging
from app.core.config import settings
from app.services.chat.providers import GeminiChatProvider, MockChatProvider
from app.services.agents.state import AgentState
from app.services.chat.guardrails import clean_output_format
from app.repositories.travel.itinerary_repository import ItineraryRepository
from app.repositories.travel.disruption_repository import DisruptionAlertRepository

logger = logging.getLogger(__name__)

def get_default_provider():
    if settings.GEMINI_API_KEY:
        return GeminiChatProvider(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
    return MockChatProvider()

async def notification_agent_node(state: AgentState) -> dict:
    """
    Reads active disruption alerts from the DisruptionAlertRepository and presents
    them conversationally to the traveler. Explains what the disruption means for
    their trip and suggests they trigger replanning if needed.
    """
    provider = get_default_provider()

    # Load active disruption alerts from DB
    alerts_context = "No active disruption alerts found for your itinerary."
    alert_rows = []

    if state.get("db"):
        try:
            # Get active itinerary first
            itinerary_repo = ItineraryRepository(state["db"])
            itineraries = await itinerary_repo.list_active()
            if itineraries:
                disruption_repo = DisruptionAlertRepository(state["db"])
                for itin in itineraries:
                    alerts = await disruption_repo.list_unresolved(itin.id)
                    for alert in alerts:
                        severity = getattr(alert, 'severity', 'moderate').upper()
                        disruption_type = getattr(alert, 'disruption_type', 'Unknown')
                        description = getattr(alert, 'description', 'No details available')
                        detected_at = getattr(alert, 'detected_at', 'Unknown time')
                        alert_rows.append({
                            "itinerary": itin.title,
                            "type": disruption_type,
                            "severity": severity,
                            "description": description,
                            "detected_at": str(detected_at)
                        })
                if alert_rows:
                    alerts_context = f"Active Disruption Alerts:\n" + "\n".join([
                        f"- [{r['severity']}] {r['type']} on '{r['itinerary']}': {r['description']} (detected: {r['detected_at']})"
                        for r in alert_rows
                    ])
        except Exception as e:
            logger.warning(f"NotificationAgent: failed to load disruption alerts: {e}")

    system_prompt = (
        "You are Tripo's alert and notification assistant. Present any active disruption alerts affecting the traveler's itinerary clearly and actionably.\n"
        "Explain what each alert means for their trip, how severe it is, and recommend next steps (e.g., 'Consider replanning your Day 3 activities').\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"A clear, concise explanation of all active alerts and recommended actions (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Alert Type\", \"Severity\", \"Affected Itinerary\", \"Description\", \"Recommended Action\"],\n"
        "    \"rows\": [[\"Weather Disruption\", \"HIGH\", \"Italy Trip\", \"Heavy rain on Day 3\", \"Move outdoor activities indoors\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "If there are no alerts, reassure the traveler that everything is on track. Do not write markdown codeblocks. Return raw JSON text only."
    )

    context = alerts_context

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
        logger.warning(f"NotificationAgent formatting failed: {e}")
        final_output = {
            "text": "✅ No active disruption alerts detected for your current itinerary. Your trip is on track!" 
                    if not alert_rows else 
                    f"⚠️ You have **{len(alert_rows)} active alert(s)** affecting your trip. Please review and consider replanning.",
            "tableData": {
                "headers": ["Alert Type", "Severity", "Description"],
                "rows": [[r["type"], r["severity"], r["description"]] for r in alert_rows]
            } if alert_rows else None,
            "links": None,
            "pdfFile": None
        }

    return {"final_output": final_output, "next_node": "__end__"}
