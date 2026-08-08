from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, EmailStr, ConfigDict

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = None

class UserResponse(BaseModel):
    id: UUID
    email: EmailStr
    name: Optional[str] = None
    email_verified: bool
    account_status: str
    is_active: bool
    role: str
    subscription_plan: Optional[str] = None
    profile_completeness: int = 0
    two_factor_enabled: bool = False
    last_login_ip: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
