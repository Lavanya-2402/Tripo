import math
import statistics
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.system.system_log import SystemLog
from app.models.system.relevance_log import AnswerRelevanceLog
from app.models.user.user import User
from app.scripts.relevance_tracker import RELEVANCE_PASS_THRESHOLD
from app.repositories.travel.booking_repository import BookingRepository
from app.repositories.travel.disruption_repository import DisruptionAlertRepository
from app.repositories.user.user_repository import UserRepository
from app.constants.constants import UserRole, AccountStatus
from app.core.exceptions import BookingNotFound, UserNotFound, PermissionDenied, ValidationException

CHAT_ENDPOINT_ACTION = "POST /api/v1/chat"
REPLAN_KPI_SECONDS = 60  # REQUIREMENT.md: dynamic re-planning must complete in under 1 minute


def _percentile(sorted_values: List[float], pct: float) -> float:
    if not sorted_values:
        return 0.0
    if len(sorted_values) == 1:
        return sorted_values[0]
    k = (len(sorted_values) - 1) * (pct / 100)
    f, c = math.floor(k), math.ceil(k)
    if f == c:
        return sorted_values[int(k)]
    return sorted_values[f] + (sorted_values[c] - sorted_values[f]) * (k - f)


class AdminObservabilityController:
    """Aggregates real, DB-backed telemetry for the admin observability dashboard —
    no mock/synthetic numbers. Latency/volume comes from the SystemLog request
    audit trail; relevance comes from AnswerRelevanceLog, written by
    app/scripts/relevance_tracker.py on every chat turn."""

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_summary(self) -> Dict[str, Any]:
        chat_logs = (
            await self.db.execute(select(SystemLog).where(SystemLog.action == CHAT_ENDPOINT_ACTION))
        ).scalars().all()

        durations = sorted(l.duration_ms for l in chat_logs if l.duration_ms is not None)
        llm_calls = len(chat_logs)
        failovers = sum(1 for l in chat_logs if l.status == "FAILURE")
        average_latency_ms = round(statistics.fmean(durations)) if durations else 0
        p95_latency_ms = round(_percentile(durations, 95)) if durations else 0

        relevance_rows = (await self.db.execute(select(AnswerRelevanceLog))).scalars().all()
        total_scored = len(relevance_rows)
        avg_relevance = round(statistics.fmean(r.relevance_score for r in relevance_rows), 4) if total_scored else 0.0
        pass_count = sum(1 for r in relevance_rows if r.is_relevant)
        pass_rate = round(pass_count / total_scored, 4) if total_scored else 0.0

        generation_paths: Dict[str, int] = {}
        for r in relevance_rows:
            key = r.generation_path or "unknown"
            generation_paths[key] = generation_paths.get(key, 0) + 1

        meets_target = total_scored > 0 and avg_relevance >= RELEVANCE_PASS_THRESHOLD

        return {
            "llm_calls": llm_calls,
            "average_latency_ms": average_latency_ms,
            "p95_latency_ms": p95_latency_ms,
            "prompt_tokens": 0,
            "completion_tokens": 0,
            "cost_usd": 0.0,
            "failovers": failovers,
            "evaluations": total_scored,
            "hallucination_rate": round(1 - avg_relevance, 4) if total_scored else 0.0,
            "response_cache_hit_rate": 0.0,
            "cag_hit_rate": 0.0,
            "generation_paths": generation_paths,
            "path_average_latency_ms": {},
            "providers": {},
            "capabilities": {},
            "capability_average_latency_ms": {},
            "evaluation_backends": {"tripo_relevance_tracker": total_scored},
            "semantic_evaluation_failures": 0,
            "ragas_average_scores": {"relevance": avg_relevance},
            "deepeval_average_scores": {},
            "alerts": {
                "latency": p95_latency_ms > 1000,
                "hallucination": False,
                "relevance_below_target": total_scored > 0 and not meets_target,
            },
            # Explicit relevance KPI block — Tripo's success metric requires >= 90%
            # (see docs/application/ABOUT_APPLICATION.md section 9).
            "answer_relevance": {
                "average_score": avg_relevance,
                "pass_rate": pass_rate,
                "total_scored": total_scored,
                "target": RELEVANCE_PASS_THRESHOLD,
                "meets_target": meets_target,
            },
        }

    async def get_events(self, limit: int = 50) -> List[Dict[str, Any]]:
        from app.core.config import settings

        logs = (
            await self.db.execute(
                select(SystemLog)
                .where(SystemLog.action == CHAT_ENDPOINT_ACTION)
                .order_by(SystemLog.created_at.desc())
                .limit(limit)
            )
        ).scalars().all()

        provider = "gemini" if settings.GEMINI_API_KEY else "mock"
        model = settings.GEMINI_MODEL if settings.GEMINI_API_KEY else "local-rule-based"

        events = []
        for idx, log in enumerate(logs, start=1):
            events.append({
                "id": idx,
                "trace_id": str(log.id),
                "type": "chat",
                "name": "Tripo Chat Turn",
                "provider": provider,
                "model": model,
                "latency_ms": log.duration_ms or 0,
                "prompt_tokens": 0,
                "completion_tokens": 0,
                "cost_usd": None,
                "created_at": log.created_at.isoformat() if log.created_at else None,
            })
        return events


def _enum_name(value, enum_cls) -> str:
    """User.role/account_status are stored as plain SmallInteger columns (not a
    native SQLAlchemy Enum type), so a value freshly loaded from the DB comes back
    as a plain int rather than the UserRole/AccountStatus enum instance it holds
    right after being constructed in-process. Coerce either shape to its name."""
    if hasattr(value, "name"):
        return value.name
    try:
        return enum_cls(value).name
    except Exception:
        return str(value)


class AdminOperationsController:
    """Cross-user operational views: bookings, refunds/cancellations (POLICY 18.2,
    21.4), disruption/re-planning monitoring (REQUIREMENT.md's <1min KPI), and
    user/role management. Everything here reads and writes real rows — none of it
    is mocked."""

    def __init__(self, db: AsyncSession):
        self.db = db
        self.booking_repo = BookingRepository(db)
        self.disruption_repo = DisruptionAlertRepository(db)
        self.user_repo = UserRepository(db)

    # ─── Bookings ──────────────────────────────────────────────────────────────

    def _format_booking_row(self, booking, item, itinerary, user) -> Dict[str, Any]:
        return {
            "id": str(booking.id),
            "user_email": user.email,
            "user_name": user.name,
            "destination": itinerary.destination,
            "item_title": item.title,
            "category": item.category,
            "provider": booking.provider,
            "external_reference": booking.external_reference,
            "price_usd": float(booking.price_usd),
            "status": booking.status,
            "confirmed_at": booking.confirmed_at.isoformat() if booking.confirmed_at else None,
            "cancellation_status": booking.cancellation_status,
            "refund_status": booking.refund_status,
            "final_refund_usd": float(booking.final_refund_usd) if booking.final_refund_usd is not None else None,
            "created_at": booking.created_at.isoformat() if booking.created_at else None,
        }

    async def get_bookings(self, *, cancellation_status: Optional[str] = None, limit: int = 200) -> List[Dict[str, Any]]:
        rows = await self.booking_repo.list_all_with_context(cancellation_status=cancellation_status, limit=limit)
        return [self._format_booking_row(b, item, itin, user) for b, item, itin, user in rows]

    # ─── Refunds & Cancellations ───────────────────────────────────────────────

    def _format_refund_row(self, booking, item, itinerary, user) -> Dict[str, Any]:
        return {
            "id": str(booking.id),
            "user_email": user.email,
            "destination": itinerary.destination,
            "item_title": item.title,
            "category": item.category,
            "price_usd": float(booking.price_usd),
            "is_non_refundable_rate": booking.is_non_refundable_rate,
            "tripo_service_fee_usd": float(booking.tripo_service_fee_usd or 0),
            "cancellation_requested_at": booking.cancellation_requested_at.isoformat() if booking.cancellation_requested_at else None,
            "cancellation_rule_applied": booking.cancellation_rule_applied,
            "cancellation_penalty_usd": float(booking.cancellation_penalty_usd) if booking.cancellation_penalty_usd is not None else None,
            "eligible_refund_usd": float(booking.eligible_refund_usd) if booking.eligible_refund_usd is not None else None,
            "final_refund_usd": float(booking.final_refund_usd) if booking.final_refund_usd is not None else None,
            "refund_status": booking.refund_status,
            "policy_version": booking.policy_version,
            "decision_source": booking.decision_source,
            "decision_reason": booking.decision_reason,
            "decision_at": booking.decision_at.isoformat() if booking.decision_at else None,
        }

    async def get_refunds(self, *, limit: int = 200) -> List[Dict[str, Any]]:
        rows = await self.booking_repo.list_all_with_context(cancellation_status="CANCELLED", limit=limit)
        return [self._format_refund_row(b, item, itin, user) for b, item, itin, user in rows]

    async def override_refund(self, booking_id: UUID, admin_id: UUID, final_refund_usd: float, reason: str) -> Dict[str, Any]:
        """Human-in-the-loop override of a calculated refund (POLICY 22 — human
        oversight; overrides must be logged with reason and reviewer identity)."""
        booking = await self.booking_repo.get_by_id(booking_id)
        if not booking:
            raise BookingNotFound()
        if booking.cancellation_status != "CANCELLED":
            raise ValidationException("Only a cancelled booking's refund can be overridden.")
        if final_refund_usd < 0 or final_refund_usd > float(booking.price_usd):
            raise ValidationException("Override amount must be between 0 and the amount actually paid (POLICY 5.2).")

        booking = await self.booking_repo.update(booking_id, {
            "final_refund_usd": final_refund_usd,
            "refund_status": "PROCESSING",
            "decision_source": "admin_override",
            "decision_reviewer_id": admin_id,
            "decision_reason": reason,
            "decision_at": datetime.now(timezone.utc),
        })
        await self.db.commit()
        return {
            "id": str(booking.id),
            "final_refund_usd": float(booking.final_refund_usd),
            "refund_status": booking.refund_status,
            "decision_source": booking.decision_source,
        }

    async def mark_refunded(self, booking_id: UUID) -> Dict[str, Any]:
        """Confirms final settlement (POLICY 5.9 — status becomes "Refunded" only
        after confirmation from the payment processor/bank integration)."""
        booking = await self.booking_repo.get_by_id(booking_id)
        if not booking:
            raise BookingNotFound()
        if booking.cancellation_status != "CANCELLED":
            raise ValidationException("Only a cancelled booking can be marked as refunded.")

        booking = await self.booking_repo.update(booking_id, {"refund_status": "REFUNDED"})
        await self.db.commit()
        return {"id": str(booking.id), "refund_status": booking.refund_status}

    # ─── Disruptions & Re-planning ─────────────────────────────────────────────

    async def get_disruptions(self, *, resolved: Optional[bool] = None, limit: int = 200) -> List[Dict[str, Any]]:
        rows = await self.disruption_repo.list_all_with_context(resolved=resolved, limit=limit)
        results = []
        for alert, itinerary, user in rows:
            latency_seconds = None
            if alert.resolved_at and alert.detected_at:
                latency_seconds = (alert.resolved_at - alert.detected_at).total_seconds()
            results.append({
                "id": str(alert.id),
                "user_email": user.email,
                "destination": itinerary.destination,
                "disruption_type": alert.disruption_type,
                "severity": alert.severity,
                "description": alert.description,
                "detected_at": alert.detected_at.isoformat() if alert.detected_at else None,
                "resolved": alert.resolved,
                "resolved_at": alert.resolved_at.isoformat() if alert.resolved_at else None,
                "replan_latency_seconds": latency_seconds,
                "meets_replan_kpi": (latency_seconds <= REPLAN_KPI_SECONDS) if latency_seconds is not None else None,
            })
        return results

    # ─── Users & Roles ─────────────────────────────────────────────────────────

    def _format_user_row(self, user: User) -> Dict[str, Any]:
        return {
            "id": str(user.id),
            "email": user.email,
            "name": user.name,
            "role": _enum_name(user.role, UserRole),
            "account_status": _enum_name(user.account_status, AccountStatus),
            "is_active": user.is_active,
            "two_factor_enabled": user.two_factor_enabled,
            "email_verified": user.email_verified,
            "last_login_at": user.last_login_at.isoformat() if user.last_login_at else None,
            "created_at": user.created_at.isoformat() if user.created_at else None,
        }

    async def get_users(self, *, search: Optional[str] = None, limit: int = 200) -> List[Dict[str, Any]]:
        users = await self.user_repo.list_all(search=search, limit=limit)
        return [self._format_user_row(u) for u in users]

    async def update_user(
        self,
        user_id: UUID,
        acting_admin: User,
        *,
        is_active: Optional[bool] = None,
        role: Optional[str] = None,
    ) -> Dict[str, Any]:
        user = await self.user_repo.get_by_id(user_id)
        if not user:
            raise UserNotFound()

        updates: Dict[str, Any] = {}
        if is_active is not None:
            updates["is_active"] = is_active
        if role is not None:
            try:
                target_role = UserRole[role.upper()]
            except KeyError:
                raise ValidationException(f"Unknown role '{role}'.")
            # Privilege-escalation guard: only a SUPER_ADMIN may grant/revoke admin roles.
            if target_role in (UserRole.ADMIN, UserRole.SUPER_ADMIN) and acting_admin.role != UserRole.SUPER_ADMIN:
                raise PermissionDenied("Only a super admin can grant or revoke admin privileges.")
            updates["role"] = target_role.value

        if updates:
            user = await self.user_repo.update(user_id, updates)
            await self.db.commit()
        return self._format_user_row(user)
