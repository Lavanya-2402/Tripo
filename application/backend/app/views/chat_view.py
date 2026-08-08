from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_session
from app.core.security import get_current_user
from app.models.user.user import User
from app.schemas.rag.chat import ChatRequest, ChatResponse, ConversationSessionResponse, ConversationMessageResponse
from app.controllers.chat_controller import ChatController
router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("", response_model=ChatResponse)
async def chat(
    data: ChatRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """Send a message to Tripo's conversational travel assistant."""
    controller = ChatController(db)
    return await controller.send_message(
        current_user.id,
        data.message,
        data.session_id,
        data.file,
        audio_url=data.audio_url,
        image_url=data.image_url,
        welcome_message=data.welcome_message,
        rag_services=getattr(request.app.state, "rag_services", None)
    )


@router.get("/sessions", response_model=List[ConversationSessionResponse])
async def list_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """List all chat sessions for the current user."""
    controller = ChatController(db)
    return await controller.list_sessions(current_user.id)


@router.get("/sessions/{session_id}/messages", response_model=List[ConversationMessageResponse])
async def get_session_messages(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """Retrieve all messages in a specific session."""
    controller = ChatController(db)
    return await controller.get_session_messages(current_user.id, session_id)


@router.delete("/sessions/{session_id}")
async def delete_session(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """Delete a chat session."""
    controller = ChatController(db)
    deleted = await controller.delete_session(current_user.id, session_id)
    return {"success": deleted}
