from typing import List, Optional
from uuid import UUID
from sqlalchemy import select
from sqlalchemy.engine import Row
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.travel.booking import Booking
from app.models.travel.itinerary_item import ItineraryItem
from app.models.travel.itinerary import Itinerary
from app.models.user.user import User
from app.repositories.base_repository import BaseRepository

class BookingRepository(BaseRepository[Booking]):
    def __init__(self, db: AsyncSession):
        super().__init__(Booking, db)

    async def list_by_user(self, user_id: UUID) -> List[Booking]:
        stmt = (
            select(Booking)
            .where(Booking.user_id == user_id)
            .order_by(Booking.created_at.desc())
        )
        result = await self.db.execute(stmt)
        return list(result.scalars().all())

    async def list_all_with_context(
        self,
        *,
        cancellation_status: Optional[str] = None,
        limit: int = 200,
    ) -> List[Row]:
        """Admin cross-user listing: each row is (Booking, ItineraryItem, Itinerary,
        User) so the admin dashboard can show provider/payment/cancellation/refund
        status alongside who booked what and for which trip (POLICY 18.2)."""
        stmt = (
            select(Booking, ItineraryItem, Itinerary, User)
            .join(ItineraryItem, Booking.itinerary_item_id == ItineraryItem.id)
            .join(Itinerary, ItineraryItem.itinerary_id == Itinerary.id)
            .join(User, Booking.user_id == User.id)
            .order_by(Booking.created_at.desc())
            .limit(limit)
        )
        if cancellation_status:
            stmt = stmt.where(Booking.cancellation_status == cancellation_status)
        result = await self.db.execute(stmt)
        return list(result.all())
