from typing import Any, Dict, List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.core.security import get_current_admin
from app.models.user.user import User
from app.controllers.admin_controller import AdminObservabilityController, AdminOperationsController
from app.services.cache.redis_service import redis_service

admin_router = APIRouter(prefix="/admin", tags=["Admin"])
health_router = APIRouter(tags=["Health"])


class RefundOverrideRequest(BaseModel):
    final_refund_usd: float
    reason: str


class UserUpdateRequest(BaseModel):
    is_active: Optional[bool] = None
    role: Optional[str] = None


@admin_router.get("/observability/summary")
async def get_observability_summary(
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> Dict[str, Any]:
    """Real, DB-backed telemetry summary for the AI command center — highlights
    whether Tripo's answer relevance KPI (target >= 90%) is being met."""
    controller = AdminObservabilityController(db)
    return await controller.get_summary()


@admin_router.get("/observability/events")
async def get_observability_events(
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> List[Dict[str, Any]]:
    """Recent chat-turn latency trace events, sourced from the request audit log."""
    controller = AdminObservabilityController(db)
    return await controller.get_events()


@health_router.get("/health/ready")
async def health_ready(db: AsyncSession = Depends(get_session)) -> Dict[str, Any]:
    """Readiness probe checking real dependency connectivity (Postgres, Redis)."""
    dependencies = {"postgres": False, "redis": False}

    try:
        await db.execute(text("SELECT 1"))
        dependencies["postgres"] = True
    except Exception:
        dependencies["postgres"] = False

    if redis_service.redis is not None:
        try:
            await redis_service.redis.ping()
            dependencies["redis"] = True
        except Exception:
            dependencies["redis"] = False

    status_str = "ready" if all(dependencies.values()) else "degraded"
    return {"status": status_str, "dependencies": dependencies}


# ─── Bookings & Refunds (POLICY 18.2, 5, 21.4) ─────────────────────────────────

@admin_router.get("/bookings")
async def get_bookings(
    cancellation_status: Optional[str] = Query(None),
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> List[Dict[str, Any]]:
    """Cross-user booking list with provider/payment/cancellation/refund status."""
    controller = AdminOperationsController(db)
    return await controller.get_bookings(cancellation_status=cancellation_status)


@admin_router.get("/refunds")
async def get_refunds(
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> List[Dict[str, Any]]:
    """Refund audit queue: policy version, rule applied, penalty, eligible/final refund."""
    controller = AdminOperationsController(db)
    return await controller.get_refunds()


@admin_router.post("/refunds/{booking_id}/override")
async def override_refund(
    booking_id: UUID,
    data: RefundOverrideRequest,
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> Dict[str, Any]:
    """Human-oversight override of a calculated refund (POLICY 22) — logged with reviewer identity and reason."""
    controller = AdminOperationsController(db)
    return await controller.override_refund(booking_id, current_admin.id, data.final_refund_usd, data.reason)


@admin_router.post("/refunds/{booking_id}/mark-refunded")
async def mark_refunded(
    booking_id: UUID,
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> Dict[str, Any]:
    """Confirms final settlement (POLICY 5.9)."""
    controller = AdminOperationsController(db)
    return await controller.mark_refunded(booking_id)


# ─── Disruptions & Re-planning (REQUIREMENT.md <1min KPI) ──────────────────────

@admin_router.get("/disruptions")
async def get_disruptions(
    resolved: Optional[bool] = Query(None),
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> List[Dict[str, Any]]:
    """Cross-user disruption alerts with computed re-planning latency."""
    controller = AdminOperationsController(db)
    return await controller.get_disruptions(resolved=resolved)


# ─── Users & Roles ──────────────────────────────────────────────────────────────

@admin_router.get("/users")
async def get_users(
    search: Optional[str] = Query(None),
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> List[Dict[str, Any]]:
    """Search/list users with role, account status, MFA and activity info."""
    controller = AdminOperationsController(db)
    return await controller.get_users(search=search)


@admin_router.patch("/users/{user_id}")
async def update_user(
    user_id: UUID,
    data: UserUpdateRequest,
    current_admin: User = Depends(get_current_admin),
    db: AsyncSession = Depends(get_session),
) -> Dict[str, Any]:
    """Update a user's active/suspended status or role. Granting/revoking admin
    roles requires the acting user to be a SUPER_ADMIN (privilege-escalation guard)."""
    controller = AdminOperationsController(db)
    return await controller.update_user(user_id, current_admin, is_active=data.is_active, role=data.role)
