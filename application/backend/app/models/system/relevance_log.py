from datetime import datetime, timezone
from typing import Optional
from uuid import UUID, uuid4
from sqlalchemy import String, Float, Boolean, Text, DateTime
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column
from app.models.base import Base


class AnswerRelevanceLog(Base):
    """One row per scored conversational answer. Powers the admin observability
    dashboard's relevance KPI (target: >= 90%) and is written to by both the live
    chat pipeline and the standalone app/scripts/relevance_tracker.py backfill tool."""

    __tablename__ = "answer_relevance_logs"

    id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, default=uuid4)
    session_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True, index=True)
    user_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True, index=True)
    generation_path: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)

    query: Mapped[str] = mapped_column(Text, nullable=False)
    answer: Mapped[str] = mapped_column(Text, nullable=False)

    relevance_score: Mapped[float] = mapped_column(Float, nullable=False)
    is_relevant: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    scoring_method: Mapped[str] = mapped_column(String(50), default="lexical_only")

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), index=True)
