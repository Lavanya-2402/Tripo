from datetime import datetime, timezone
from typing import Optional
from uuid import UUID, uuid4
from sqlalchemy import String, Numeric, Boolean, Text, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base

class Booking(Base):
    __tablename__ = "bookings"

    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    itinerary_item_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("itinerary_items.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    provider: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    external_reference: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    price_usd: Mapped[float] = mapped_column(Numeric(10, 2), default=0, nullable=False)
    status: Mapped[str] = mapped_column(String(20), default="DRAFT", nullable=False)
    confirmed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # --------------------------------------------------------------------------
    # Cancellation & refund audit trail (POLICY 5, 21.4 in the Tripo policy pack).
    # Populated by app.services.travel.refund_engine when a booking is cancelled.
    # --------------------------------------------------------------------------
    is_non_refundable_rate: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    tripo_service_fee_usd: Mapped[float] = mapped_column(Numeric(10, 2), default=0, nullable=False)

    cancellation_status: Mapped[str] = mapped_column(String(20), default="NONE", nullable=False)  # NONE | CANCELLED
    cancellation_requested_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    cancellation_rule_applied: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    cancellation_penalty_usd: Mapped[Optional[float]] = mapped_column(Numeric(10, 2), nullable=True)

    refund_status: Mapped[str] = mapped_column(String(30), default="NOT_APPLICABLE", nullable=False)  # NOT_APPLICABLE | PENDING_PROVIDER | PROCESSING | REFUNDED | DENIED
    eligible_refund_usd: Mapped[Optional[float]] = mapped_column(Numeric(10, 2), nullable=True)
    final_refund_usd: Mapped[Optional[float]] = mapped_column(Numeric(10, 2), nullable=True)

    policy_version: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    decision_source: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)  # system_auto | admin_override
    decision_reviewer_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)
    decision_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    decision_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
