from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_session
from app.core.security import get_current_user
from app.models.user.user import User
from app.schemas.user.user import UserResponse

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("/me", response_model=UserResponse)
async def get_me(
    current_user: User = Depends(get_current_user)
):
    """Retrieve details for currently authenticated user."""
    name = "Unknown"
    if current_user.profile:
        parts = [current_user.profile.first_name, current_user.profile.middle_name, current_user.profile.last_name]
        name = " ".join([p for p in parts if p]).strip() or "Unknown"
    elif current_user.name:
        name = current_user.name

    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        name=name,
        email_verified=current_user.email_verified,
        account_status=current_user.account_status.name if hasattr(current_user.account_status, 'name') else str(current_user.account_status),
        is_active=current_user.is_active,
        role=current_user.role.name if hasattr(current_user.role, 'name') else str(current_user.role),
        subscription_plan=None,
        profile_completeness=0,
        two_factor_enabled=current_user.two_factor_enabled,
        last_login_ip=str(current_user.last_login_ip) if current_user.last_login_ip else None,
        created_at=current_user.created_at,
        updated_at=current_user.updated_at
    )

# --------------------------------------------------------------------------
# Notifications
# --------------------------------------------------------------------------

@router.get("/notifications")
async def list_notifications(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Retrieve all notifications for the current authenticated user."""
    result = await db.execute(
        text("SELECT id, user_id, type, title, message, action_url, is_read, metadata, created_at FROM user_notifications WHERE user_id = :user_id ORDER BY created_at DESC"),
        {"user_id": current_user.id}
    )
    items = []
    for row in result.all():
        items.append({
            "id": str(row[0]),
            "user_id": str(row[1]),
            "type": row[2],
            "title": row[3],
            "message": row[4],
            "action_url": row[5],
            "is_read": row[6],
            "metadata": row[7],
            "created_at": row[8].isoformat() if row[8] else None
        })
    return items

@router.get("/notifications/unread-count")
async def get_unread_count(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Return count of unread user notifications."""
    result = await db.execute(
        text("SELECT COUNT(*) FROM user_notifications WHERE user_id = :user_id AND is_read = false"),
        {"user_id": current_user.id}
    )
    count = result.scalar() or 0
    return {"count": count}

@router.post("/notifications/{notification_id}/read")
async def mark_as_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session)
):
    """Mark a user notification as read."""
    await db.execute(
        text("UPDATE user_notifications SET is_read = true WHERE id = :id AND user_id = :user_id"),
        {"id": notification_id, "user_id": current_user.id}
    )
    await db.commit()
    return {"success": True}
