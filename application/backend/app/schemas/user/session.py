from datetime import datetime
from typing import Optional, List, Any
from uuid import UUID
from pydantic import BaseModel, ConfigDict

class RevokeSession(BaseModel):
    reason: Optional[str] = "User requested revocation"

class RevokeAllSessions(BaseModel):
    reason: Optional[str] = "Logout from all devices"

class UserSessionSchema(BaseModel):
    id: UUID
    device_name: Optional[str] = None
    ip_address: Optional[str] = None
    country: Optional[str] = None
    city: Optional[str] = None
    last_activity_at: datetime
    expires_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class ActiveSessionsResponse(BaseModel):
    sessions: List[UserSessionSchema]
    active_sessions_count: int
    max_sessions: int
