from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.rag.cag import CAGContext
from app.repositories.base_repository import BaseRepository


class CAGContextRepository(BaseRepository[CAGContext]):
    def __init__(self, db: AsyncSession):
        super().__init__(CAGContext, db)

    async def get_by_name(self, name: str) -> Optional[CAGContext]:
        stmt = select(CAGContext).where(CAGContext.name == name)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def list_active(self) -> List[CAGContext]:
        stmt = select(CAGContext).where(CAGContext.is_active.is_(True))
        result = await self.db.execute(stmt)
        return list(result.scalars().all())
