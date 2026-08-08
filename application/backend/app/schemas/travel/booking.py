from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict

class BookingDraftRequest(BaseModel):
    itinerary_item_id: UUID
    provider: Optional[str] = None

class BookingCancelRequest(BaseModel):
    reason: Optional[str] = None
    provider_cancelled: bool = False

class BookingResponse(BaseModel):
    id: UUID
    itinerary_item_id: UUID
    user_id: UUID
    provider: Optional[str] = None
    external_reference: Optional[str] = None
    price_usd: float
    status: str
    confirmed_at: Optional[datetime] = None

    is_non_refundable_rate: bool = False
    tripo_service_fee_usd: float = 0
    cancellation_status: str = "NONE"
    cancellation_requested_at: Optional[datetime] = None
    cancellation_rule_applied: Optional[str] = None
    cancellation_penalty_usd: Optional[float] = None
    refund_status: str = "NOT_APPLICABLE"
    eligible_refund_usd: Optional[float] = None
    final_refund_usd: Optional[float] = None
    policy_version: Optional[str] = None
    decision_source: Optional[str] = None
    decision_reason: Optional[str] = None
    decision_at: Optional[datetime] = None

    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
