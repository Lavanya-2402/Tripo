from typing import TypedDict, List, Dict, Any, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession

class AgentState(TypedDict):
    query: str
    history: List[str]
    next_node: str
    db: Optional[AsyncSession]
    user_id: Optional[UUID]
    weather_data: Optional[Dict[str, Any]]
    itinerary_data: Optional[Dict[str, Any]]
    booking_data: Optional[Dict[str, Any]]
    profile_data: Optional[Dict[str, Any]]
    budget_data: Optional[Dict[str, Any]]
    file: Optional[Dict[str, str]]
    final_output: Optional[Dict[str, Any]]
    # App-wide RAG singletons (embedder/vector store/retrieval pipeline), built once at
    # startup in main.py's lifespan and threaded through so agents can ground answers
    # in retrieved knowledge-base chunks (see app.services.chat.reference.services_bundle).
    rag_services: Optional[Any]
