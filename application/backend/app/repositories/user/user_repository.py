from typing import List, Optional
from uuid import UUID
from sqlalchemy import select, or_
from sqlalchemy.orm import selectinload
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user.user import User
from app.repositories.base_repository import BaseRepository

class UserRepository(BaseRepository[User]):
    def __init__(self, db: AsyncSession):
        super().__init__(User, db)

    async def list_all(self, *, search: Optional[str] = None, limit: int = 200) -> List[User]:
        stmt = select(User).order_by(User.created_at.desc()).limit(limit)
        if search:
            like = f"%{search}%"
            stmt = stmt.where(or_(User.email.ilike(like), User.name.ilike(like)))
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def get_by_id(self, id: UUID) -> Optional[User]:
        stmt = select(User).options(selectinload(User.profile)).where(User.id == id)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> Optional[User]:
        stmt = select(User).options(selectinload(User.profile)).where(User.email == email)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    async def get_by_verification_token(self, token: str) -> Optional[User]:
        stmt = select(User).where(User.email_verification_token == token)
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()
