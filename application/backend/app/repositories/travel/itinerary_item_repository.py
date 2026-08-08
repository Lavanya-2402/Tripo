from typing import List
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.travel.itinerary_item import ItineraryItem
from app.repositories.base_repository import BaseRepository

class ItineraryItemRepository(BaseRepository[ItineraryItem]):
    def __init__(self, db: AsyncSession):
        super().__init__(ItineraryItem, db)

    async def list_by_itinerary(self, itinerary_id: UUID) -> List[ItineraryItem]:
        stmt = (
            select(ItineraryItem)
            .where(ItineraryItem.itinerary_id == itinerary_id)
            .order_by(ItineraryItem.day, ItineraryItem.start_time)
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())
