from typing import List, Optional
from uuid import UUID
from sqlalchemy import select, and_
from sqlalchemy.engine import Row
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.travel.disruption_alert import DisruptionAlert
from app.models.travel.itinerary import Itinerary
from app.models.user.user import User
from app.repositories.base_repository import BaseRepository

class DisruptionAlertRepository(BaseRepository[DisruptionAlert]):
    def __init__(self, db: AsyncSession):
        super().__init__(DisruptionAlert, db)

    async def list_unresolved(self, itinerary_id: UUID) -> List[DisruptionAlert]:
        stmt = (
            select(DisruptionAlert)
            .where(
                and_(
                    DisruptionAlert.itinerary_id == itinerary_id,
                    DisruptionAlert.resolved.is_(False),
                )
            )
            .order_by(DisruptionAlert.detected_at.desc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def list_all_with_context(self, *, resolved: Optional[bool] = None, limit: int = 200) -> List[Row]:
        """Admin cross-user listing: each row is (DisruptionAlert, Itinerary, User),
        so the dashboard can show replan latency (resolved_at - detected_at) against
        REQUIREMENT.md's <1 minute re-planning KPI."""
        stmt = (
            select(DisruptionAlert, Itinerary, User)
            .join(Itinerary, DisruptionAlert.itinerary_id == Itinerary.id)
            .join(User, Itinerary.user_id == User.id)
            .order_by(DisruptionAlert.detected_at.desc())
            .limit(limit)
        )
        if resolved is not None:
            stmt = stmt.where(DisruptionAlert.resolved.is_(resolved))
        result = await self.db.execute(stmt)
        return list(result.all())
