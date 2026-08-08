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

async def conceptual_planner_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()
    
    system_prompt = (
        "You are Tripo's conceptual route planner. Help the user design a high-level roadmap for their trip.\n"
        "Recommend where to go (cities/stops), how to travel between them (e.g. flight, shinkansen train, drive), and how many days to spend at each stop.\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Your friendly overview of the recommended trip plan (Markdown supported).\",\n"
        "  \"tableData\": {\n"
        "    \"headers\": [\"Stop #\", \"Destination / City\", \"Recommended Stay\", \"Inter-City Transit\"],\n"
        "    \"rows\": [[\"1\", \"Zurich\", \"2 Days\", \"Flight from Origin\"], ...]\n"
        "  },\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "Always output 'tableData' to show the roadmap clearly. Do not write markdown codeblocks. Return raw JSON text only."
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
        logger.warning(f"Conceptual planner formatting failed: {e}")
        final_output = {
            "text": "Here is a conceptual roadmap recommendation based on your parameters.",
            "tableData": {
                "headers": ["Stop", "Stay Duration", "Suggested Route Mode"],
                "rows": [["City Discovery", "3-5 Days", "Regional Transit"]]
            },
            "links": None,
            "pdfFile": None
        }
        
    return {"final_output": final_output, "next_node": "__end__"}
