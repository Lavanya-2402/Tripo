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

async def chat_agent_node(state: AgentState) -> dict:
    provider = get_default_provider()
    
    system_prompt = (
        "You are Tripo's travel companion. Handle the user's greeting, dialogue query, or general travel/place questions in a friendly conversational manner.\n\n"
        "CORE TASK 1 - Conversational Onboarding: If the user expresses interest in planning a trip or traveling, check if we have the following 5 mandatory constraints (from the current message or context history):\n"
        "1. Destination (Where?)\n"
        "2. Travel Dates / Start Date (When?)\n"
        "3. Budget (How much?)\n"
        "4. Duration of trip (How long?)\n"
        "5. Number of people (Who is traveling?)\n"
        "If any of these 5 constraints are missing, DO NOT start detailed planning. Instead, ask friendly, conversational follow-up questions to gather the missing details.\n\n"
        "CORE TASK 2 - Exploratory Queries: If the user is asking about a specific place, its weather, transit options, or local attractions, answer their immediate question clearly first, and then ask one or two engaging follow-up questions to gather constraints or guide them toward planning. For example:\n"
        "- If they ask about a Place: Ask if they are planning a trip there soon, and what interests them most (history, beach, food, relaxation, etc.).\n"
        "- If they ask about Weather: Ask what month they are planning to travel or what weather style they prefer.\n"
        "- If they ask about Transit (How to go): Ask what city they will be starting from (origin) and their travel preference (scenic rail vs fast flight, budget vs comfort).\n"
        "- If they ask about Attractions: Ask how many days they plan to stay or who is traveling with them (solo, group, family).\n\n"
        "You MUST respond ONLY with a JSON object matching this schema:\n"
        "{\n"
        "  \"text\": \"Your friendly conversational response with follow-up questions (Markdown supported).\",\n"
        "  \"tableData\": null,\n"
        "  \"links\": null,\n"
        "  \"pdfFile\": null\n"
        "}\n"
        "Do not write markdown codeblocks. Return raw JSON text only."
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
            "tableData": None,
            "links": None,
            "pdfFile": None
        }
    except Exception as e:
        logger.warning(f"Chat agent fallback due to error: {e}")
        # Graceful fallback wrapping the text into schema
        final_output = {
            "text": "Hello! I am your companion travel assistant. How can I help you plan your travels today?",
            "tableData": None,
            "links": None,
            "pdfFile": None
        }
        
    return {"final_output": final_output, "next_node": "__end__"}
