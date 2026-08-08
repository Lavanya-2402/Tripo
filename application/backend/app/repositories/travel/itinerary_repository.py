from typing import List, Optional
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.travel.itinerary import Itinerary
from app.repositories.base_repository import BaseRepository

class ItineraryRepository(BaseRepository[Itinerary]):
    def __init__(self, db: AsyncSession):
        super().__init__(Itinerary, db)

    async def list_by_user(self, user_id: UUID) -> List[Itinerary]:
        stmt = (
            select(Itinerary)
            .options(selectinload(Itinerary.items))
            .where(Itinerary.user_id == user_id)
            .order_by(Itinerary.departure_date.desc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_with_items(self, itinerary_id: UUID) -> Optional[Itinerary]:
        stmt = (
            select(Itinerary)
            .options(selectinload(Itinerary.items))
            .where(Itinerary.id == itinerary_id)
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def list_active(self) -> List[Itinerary]:
        stmt = select(Itinerary).where(Itinerary.status.in_(["draft", "active"]))
        result = await self.db.execute(stmt)
        return list(result.scalars().all())
