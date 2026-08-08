from typing import Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.travel.traveler_profile_repository import TravelerProfileRepository
from app.schemas.travel.profile import TravelerProfileUpdate, TravelerProfileResponse


class TravelProfileController:
    """MVC Controller handling Traveler Profile management."""
    def __init__(self, db: AsyncSession = None, profile_repo: Optional[TravelerProfileRepository] = None):
        self.db = db
        self.profile_repo = profile_repo or TravelerProfileRepository(db)

    async def get_or_create_profile(self, user_id: UUID) -> TravelerProfileResponse:
        profile = await self.profile_repo.get_by_user_id(user_id)
        if not profile:
            profile = await self.profile_repo.create({"user_id": user_id})
            await self.db.commit()
        return TravelerProfileResponse.model_validate(profile)

    async def update_profile(self, user_id: UUID, data: TravelerProfileUpdate) -> TravelerProfileResponse:
        profile = await self.profile_repo.get_by_user_id(user_id)
        updates = data.model_dump(exclude_unset=True)
        if not profile:
            profile = await self.profile_repo.create({"user_id": user_id, **updates})
        elif updates:
            profile = await self.profile_repo.update(profile.id, updates)
        await self.db.commit()
        return TravelerProfileResponse.model_validate(profile)

# Alias for service compatibility
TravelProfileService = TravelProfileController
