from datetime import datetime, timezone
from typing import Optional, List
from uuid import UUID, uuid4
from sqlalchemy import String, Numeric, DateTime, ForeignKey
from sqlalchemy.dialects.postgresql import UUID as PG_UUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base
from app.constants.constants import TravelerType, PacePreference, BudgetTier

class TravelerProfile(Base):
    __tablename__ = "traveler_profiles"

    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)

    traveler_type: Mapped[str] = mapped_column(String(20), default=TravelerType.SOLO.value, nullable=False)
    pace: Mapped[str] = mapped_column(String(20), default=PacePreference.MODERATE.value, nullable=False)
    budget_tier: Mapped[str] = mapped_column(String(20), default=BudgetTier.MID_RANGE.value, nullable=False)
    daily_budget_usd: Mapped[float] = mapped_column(Numeric(10, 2), default=200, nullable=False)

    cuisine_preferences: Mapped[List[str]] = mapped_column(JSONB, default=list)
    dietary_restrictions: Mapped[List[str]] = mapped_column(JSONB, default=list)
    accommodation_style: Mapped[Optional[str]] = mapped_column(String(50), default="hotel", nullable=True)
    transport_preference: Mapped[Optional[str]] = mapped_column(String(50), default="public_transit", nullable=True)
    accessibility_needs: Mapped[List[str]] = mapped_column(JSONB, default=list)
    interests: Mapped[List[str]] = mapped_column(JSONB, default=list)
    avoid: Mapped[List[str]] = mapped_column(JSONB, default=list)

    home_airport: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    preferred_airlines: Mapped[List[str]] = mapped_column(JSONB, default=list)
    seat_preference: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    home_currency: Mapped[str] = mapped_column(String(10), default="USD", nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))
