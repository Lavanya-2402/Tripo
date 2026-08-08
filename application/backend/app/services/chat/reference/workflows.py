import logging
from datetime import date, timedelta
from typing import Any, Dict, List, Optional, TypedDict
from langgraph.graph import StateGraph, START, END
from app.core.exceptions import TripoException
from app.schemas.rag.chat import Citation
from app.services.chat.reference.agents.intents import detect_intents, detect_confirmation, BOOK_TARGET_BY_INTENT
from app.services.chat.reference.agents.specialists import (
    AccommodationAgent, ActivityAgent, BookingAgent, ReviewsAgent, TravelAgent, UserProfileAgent, WeatherAgent,
)
from app.services.chat.reference.agents.tools import PluginRegistry, ToolContext, ToolPermissionDenied, invoke_tool
from app.services.llm.providers import LLMMessage
from app.services.llm.router import ResilientLLMRouter

logger = logging.getLogger(__name__)


class WorkflowState(TypedDict, total=False):
    query: str
    history: List[str]
    profile: Optional[dict]
    itinerary: Optional[dict]
    intents: List[str]
    confirm_booking_id: Optional[str]
    weather: List[dict]
    flights: List[dict]
    hotels: List[dict]
    activities: List[dict]
    reviews: List[Any]
    tool_results: List[dict]
    answer: str
    citations: List[Citation]
    confidence: float


def _fallback_answer(context_parts: List[str]) -> str:
    """Deterministic templated response used when no LLM is configured/available,
    so the app stays useful rather than returning a blank answer."""
    if not context_parts:
        return "I don't have an AI model configured right now, and I couldn't find any relevant information for that question."
    return "Here's what I found (AI summarization is unavailable right now):\n\n" + "\n\n".join(context_parts)[:1500]


def build_agent_graph(
    *,
    weather_agent: WeatherAgent,
    travel_agent: TravelAgent,
    accommodation_agent: AccommodationAgent,
    activity_agent: ActivityAgent,
    reviews_agent: ReviewsAgent,
    booking_agent: BookingAgent,
    llm: ResilientLLMRouter,
    tool_registry: PluginRegistry,
    tool_context: ToolContext,
    pending_booking_id: Optional[str] = None,
):
    async def plan_node(state: WorkflowState) -> dict:
        intents = detect_intents(state["query"])
        confirming = detect_confirmation(state["query"]) and pending_booking_id is not None
        return {
            "intents": intents,
            "confirm_booking_id": pending_booking_id if confirming else None,
        }

    async def gather_node(state: WorkflowState) -> dict:
        itinerary = state.get("itinerary") or {}
        destination = itinerary.get("destination")
        origin = itinerary.get("origin")
        departure_date = itinerary.get("departure_date")
        return_date = itinerary.get("return_date") or departure_date

        updates: Dict[str, Any] = {}

        if destination and "weather" in state["intents"] and departure_date:
            try:
                start = date.fromisoformat(str(departure_date))
                end = date.fromisoformat(str(return_date)) if return_date else start
                end = min(end, start + timedelta(days=15))
                updates["weather"] = await weather_agent.run(destination, start, end)
            except Exception as e:
                logger.warning(f"gather_node weather failed: {e}")
                updates["weather"] = []

        if destination and "flights" in state["intents"] and departure_date:
            try:
                updates["flights"] = await travel_agent.run(destination, date.fromisoformat(str(departure_date)), origin)
            except Exception as e:
                logger.warning(f"gather_node flights failed: {e}")
                updates["flights"] = []

        if destination and "hotels" in state["intents"]:
            updates["hotels"] = await accommodation_agent.run(destination)

        if destination and "activities" in state["intents"]:
            updates["activities"] = await activity_agent.run(destination)

        if "reviews" in state["intents"] or not destination:
            updates["reviews"] = await reviews_agent.run(state["query"], state.get("history"))

        tool_results: List[dict] = []

        if state.get("confirm_booking_id"):
            booking_id = state["confirm_booking_id"]
            try:
                result = await invoke_tool(
                    tool_registry, "confirm_booking", {"booking_id": booking_id}, context=tool_context
                )
                tool_results.append({"action": "confirm_booking", "success": True, "result": result})
            except ToolPermissionDenied as e:
                tool_results.append({"action": "confirm_booking", "success": False, "error": str(e)})
            except TripoException as e:
                tool_results.append({"action": "confirm_booking", "success": False, "error": str(e)})
        elif "book" in state["intents"] and itinerary.get("items"):
            # Find an undrafted item matching one of the other detected intents
            # (e.g. "book the hotel") and propose a draft — never confirms anything.
            target_category = next(
                (BOOK_TARGET_BY_INTENT[i] for i in state["intents"] if i in BOOK_TARGET_BY_INTENT), None
            )
            candidate = next(
                (item for item in itinerary["items"]
                 if (target_category is None or item.get("category") == target_category)
                 and item.get("booking_status") == "DRAFT"),
                None,
            )
            if candidate:
                try:
                    draft = await invoke_tool(
                        tool_registry, "create_booking_draft", {"itinerary_item_id": candidate["id"]}, context=tool_context
                    )
                    tool_results.append({"action": "create_booking_draft", "success": True, "result": draft})
                except TripoException as e:
                    tool_results.append({"action": "create_booking_draft", "success": False, "error": str(e)})

        updates["tool_results"] = tool_results
        return updates

    async def answer_node(state: WorkflowState) -> dict:
        context_parts = []
        citations: List[Citation] = []

        if state.get("tool_results"):
            for tr in state["tool_results"]:
                if tr["action"] == "confirm_booking" and tr["success"]:
                    context_parts.append(f"Booking confirmed: {tr['result']}")
                elif tr["action"] == "confirm_booking":
                    context_parts.append(f"Booking confirmation failed: {tr.get('error')}")
                elif tr["action"] == "create_booking_draft" and tr["success"]:
                    context_parts.append(
                        f"A booking draft was just created (not yet confirmed — nothing has been "
                        f"charged or finalized): {tr['result']}. Explicitly ask the user to confirm "
                        f"before it can be finalized."
                    )
                elif tr["action"] == "create_booking_draft":
                    context_parts.append(f"Could not create a booking draft: {tr.get('error')}")

        if state.get("weather"):
            context_parts.append(f"Weather forecast: {state['weather']}")
        if state.get("flights"):
            context_parts.append(f"Flight options: {state['flights'][:3]}")
        if state.get("hotels"):
            context_parts.append(f"Hotel options: {state['hotels'][:3]}")
        if state.get("activities"):
            context_parts.append(f"Activity options: {state['activities'][:5]}")
        if state.get("reviews"):
            for chunk in state["reviews"]:
                context_parts.append(f"[{chunk.metadata.get('city', 'guide')}] {chunk.text}")
                citations.append(Citation(
                    source_id=chunk.id,
                    title=chunk.metadata.get("city", "Travel guide"),
                    snippet=chunk.text[:200],
                ))

        context_text = "\n\n".join(context_parts) or "No specific data retrieved for this query."

        result = await llm.generate([
            LLMMessage(role="system", content=(
                "You are Tripo's travel assistant. Answer the user's question using the "
                "context below. Be concise, friendly, and specific. If the context doesn't "
                "cover the question, say so honestly rather than inventing details. Never "
                "claim a booking is confirmed unless the context explicitly says it was."
            )),
            LLMMessage(role="user", content=f"Context:\n{context_text}\n\nQuestion: {state['query']}"),
        ], temperature=0.4, max_tokens=600)

        answer = result.text or _fallback_answer(context_parts)
        has_data = any(state.get(k) for k in ("weather", "flights", "hotels", "activities", "reviews"))
        confidence = 0.8 if has_data else 0.35

        return {"answer": answer, "citations": citations, "confidence": confidence}

    graph = StateGraph(WorkflowState)
    graph.add_node("plan", plan_node)
    graph.add_node("gather", gather_node)
    graph.add_node("answer", answer_node)
    graph.add_edge(START, "plan")
    graph.add_edge("plan", "gather")
    graph.add_edge("gather", "answer")
    graph.add_edge("answer", END)
    return graph.compile()
