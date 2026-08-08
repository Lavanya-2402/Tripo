from datetime import datetime, timezone
from typing import List, Optional
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.repositories.travel.booking_repository import BookingRepository
from app.repositories.travel.itinerary_item_repository import ItineraryItemRepository
from app.repositories.travel.itinerary_repository import ItineraryRepository
from app.constants.constants import BookingStatus
from app.schemas.travel.booking import BookingDraftRequest, BookingCancelRequest, BookingResponse
from app.core.exceptions import BookingNotFound, ItineraryNotFound, ValidationException
from app.services.travel.refund_engine import calculate_refund


class BookingController:
    """MVC Controller handling booking drafts and confirmations.

    Bookings are always created as DRAFT first; confirm_booking is a separate,
    explicit user-initiated call. Nothing here auto-confirms a booking.
    """
    def __init__(
        self,
        db: AsyncSession = None,
        booking_repo: Optional[BookingRepository] = None,
        item_repo: Optional[ItineraryItemRepository] = None,
        itinerary_repo: Optional[ItineraryRepository] = None,
    ):
        self.db = db
        self.booking_repo = booking_repo or BookingRepository(db)
        self.item_repo = item_repo or ItineraryItemRepository(db)
        self.itinerary_repo = itinerary_repo or ItineraryRepository(db)

    async def create_draft(self, user_id: UUID, data: BookingDraftRequest) -> BookingResponse:
        item = await self.item_repo.get_by_id(data.itinerary_item_id)
        if not item:
            raise ItineraryNotFound()

        booking = await self.booking_repo.create({
            "itinerary_item_id": item.id,
            "user_id": user_id,
            "provider": data.provider,
            "price_usd": item.price_usd,
            "status": BookingStatus.DRAFT.value,
        })
        await self.item_repo.update(item.id, {"booking_status": BookingStatus.DRAFT.value})
        await self.db.commit()
        return BookingResponse.model_validate(booking)

    async def confirm_booking(self, user_id: UUID, booking_id: UUID) -> BookingResponse:
        booking = await self.booking_repo.get_by_id(booking_id)
        if not booking or booking.user_id != user_id:
            raise BookingNotFound()

        booking = await self.booking_repo.update(booking_id, {
            "status": BookingStatus.CONFIRMED.value,
            "confirmed_at": datetime.now(timezone.utc),
        })
        await self.item_repo.update(booking.itinerary_item_id, {"booking_status": BookingStatus.CONFIRMED.value})
        await self.db.commit()
        return BookingResponse.model_validate(booking)

    async def list_bookings(self, user_id: UUID) -> List[BookingResponse]:
        bookings = await self.booking_repo.list_by_user(user_id)
        return [BookingResponse.model_validate(b) for b in bookings]

    async def cancel_booking(self, user_id: UUID, booking_id: UUID, data: BookingCancelRequest) -> BookingResponse:
        """Cancels a booking and computes its eligible/final refund via
        app.services.travel.refund_engine, following POLICY 4/5. A DRAFT booking
        (payment never captured) is simply cancelled with no refund calculation
        (POLICY 5.6 — void the authorization rather than create a refund)."""
        booking = await self.booking_repo.get_by_id(booking_id)
        if not booking or booking.user_id != user_id:
            raise BookingNotFound()
        if booking.cancellation_status == "CANCELLED":
            raise ValidationException("This booking has already been cancelled.")

        item = await self.item_repo.get_by_id(booking.itinerary_item_id)
        if not item:
            raise ItineraryNotFound()
        itinerary = await self.itinerary_repo.get_by_id(item.itinerary_id)
        if not itinerary:
            raise ItineraryNotFound()

        now = datetime.now(timezone.utc)
        updates = {
            "cancellation_status": "CANCELLED",
            "cancellation_requested_at": now,
            "decision_source": "system_auto",
            "decision_at": now,
            "decision_reason": data.reason,
        }

        if booking.status != BookingStatus.CONFIRMED.value:
            # Nothing was ever captured for a draft booking — void it, no refund to calculate (POLICY 5.6).
            updates["refund_status"] = "NOT_APPLICABLE"
        else:
            total_nights = max(1, (itinerary.return_date - itinerary.departure_date).days) if itinerary.return_date else 1
            result = calculate_refund(
                category=item.category,
                price_usd=float(booking.price_usd),
                itinerary_departure_date=itinerary.departure_date,
                item_day=item.day,
                item_start_time=item.start_time,
                item_time_slot=item.time_slot,
                is_non_refundable_rate=booking.is_non_refundable_rate,
                tripo_service_fee_usd=float(booking.tripo_service_fee_usd or 0),
                provider_cancelled=data.provider_cancelled,
                total_nights=total_nights,
                now=now.replace(tzinfo=None),
            )
            updates.update({
                "cancellation_rule_applied": result.rule_applied,
                "cancellation_penalty_usd": result.provider_penalty_usd,
                "eligible_refund_usd": result.eligible_refund_usd,
                "final_refund_usd": result.final_refund_usd,
                "policy_version": result.policy_version,
                "refund_status": "PENDING_PROVIDER" if result.final_refund_usd > 0 else "DENIED",
            })

        booking = await self.booking_repo.update(booking_id, updates)
        await self.item_repo.update(item.id, {"booking_status": "CANCELLED"})
        await self.db.commit()
        return BookingResponse.model_validate(booking)

# Alias for service compatibility
BookingService = BookingController
