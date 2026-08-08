from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, ConfigDict

class DisruptionAlertResponse(BaseModel):
    id: UUID
    itinerary_id: UUID
    affected_item_id: Optional[UUID] = None
    disruption_type: str
    severity: str
    description: str
    detected_at: datetime
    resolved: bool
    resolved_at: Optional[datetime] = None
    replan_suggested: bool

    model_config = ConfigDict(from_attributes=True)
