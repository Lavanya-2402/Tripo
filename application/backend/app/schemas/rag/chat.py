from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


class ChatFile(BaseModel):
    base64: str
    mime_type: str


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    session_id: Optional[UUID] = None
    welcome_message: Optional[str] = None
    file: Optional[ChatFile] = None
    audio_url: Optional[str] = None
    image_url: Optional[str] = None


class Citation(BaseModel):
    source_id: str
    title: str
    snippet: Optional[str] = None


class ChatResponse(BaseModel):
    session_id: UUID
    answer: str
    citations: List[Citation] = Field(default_factory=list)
    generation_path: Optional[str] = None
    confidence: float = 0.0
    pending_confirmation: Optional[str] = None
    tool_results: List[dict] = Field(default_factory=list)


class MessageAttachmentResponse(BaseModel):
    id: UUID
    file_type: str
    file_url: str
    file_key: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConversationMessageResponse(BaseModel):
    id: UUID
    role: str
    content: str
    citations: List[Citation] = Field(default_factory=list)
    generation_path: Optional[str] = None
    audio_url: Optional[str] = None
    image_url: Optional[str] = None
    attachments: List[MessageAttachmentResponse] = Field(default_factory=list)
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ConversationSessionResponse(BaseModel):
    id: UUID
    title: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
