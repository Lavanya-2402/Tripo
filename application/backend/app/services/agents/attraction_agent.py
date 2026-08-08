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

async def attraction_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()

    system_prompt = (
        "You are Tripo's attraction and activity discovery companion. Recommend and describe nearby sights, monuments, cultural attractions, and local activities for a given destination.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Your friendly narrative describing highlights and recommendations (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Attraction / Activity\", \"Category\", \"Location\", \"Opening Hours\", \"Avg. Rating\"],\n"
        "    \"rows\": [[\"Colosseum\", \"Historical Monument\", \"Rome, Italy\", \"9AM – 6PM\", \"★ 4.8\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "Always output 'tableData' to display attraction highlights. Do not write markdown codeblocks. Return raw JSON text only."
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
        logger.warning(f"AttractionAgent formatting failed: {e}")
        final_output = {
            "text": "Here are the top attractions and activities I recommend nearby.",
            "tableData": {
                "headers": ["Attraction", "Category", "Avg. Rating"],
                "rows": [["City Center Landmark", "Sightseeing", "★ 4.5"]]
            },
            "links": None,
            "pdfFile": None
        }

    return {"final_output": final_output, "next_node": "__end__"}
