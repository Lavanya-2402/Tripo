from uuid import UUID
from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_session
from app.core.security import get_current_user
from app.models.user.user import User
from app.schemas.user.session import ActiveSessionsResponse, RevokeSession, RevokeAllSessions
from app.controllers.session_controller import SessionController

router = APIRouter(prefix="/sessions", tags=["Sessions"])

@router.get("", response_model=ActiveSessionsResponse)
async def get_active_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Retrieve all active sessions for the current user."""
    controller = SessionController(db)
    return await controller.get_active_sessions(current_user.id)

@router.delete("/{session_id}", status_code=status.HTTP_200_OK)
async def revoke_session(
    session_id: UUID,
    data: RevokeSession = RevokeSession(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Revoke a specific session."""
    controller = SessionController(db)
    success = await controller.revoke_session(current_user.id, session_id, data)
    return {"success": success, "message": "Session revoked successfully"}

@router.delete("/all", status_code=status.HTTP_200_OK)
async def revoke_all_sessions(
    data: RevokeAllSessions = RevokeAllSessions(),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Logout from all devices and revoke all active sessions."""
    controller = SessionController(db)
    count = await controller.revoke_all_sessions(current_user.id, data)
    return {"success": True, "revoked_count": count, "message": f"Revoked {count} active sessions"}
