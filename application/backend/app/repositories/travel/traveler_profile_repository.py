from typing import Optional
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.travel.traveler_profile import TravelerProfile
from app.repositories.base_repository import BaseRepository

class TravelerProfileRepository(BaseRepository[TravelerProfile]):
    def __init__(self, db: AsyncSession):
        super().__init__(TravelerProfile, db)

    async def get_by_user_id(self, user_id: UUID) -> Optional[TravelerProfile]:
        stmt = select(TravelerProfile).where(TravelerProfile.user_id == user_id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()
