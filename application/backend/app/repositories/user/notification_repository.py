from typing import Optional, Dict, Any
from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.models.user.notification import UserNotification
from app.repositories.base_repository import BaseRepository
from app.constants.constants import NotificationType

class NotificationRepository(BaseRepository[UserNotification]):
    def __init__(self, db: AsyncSession):
        super().__init__(UserNotification, db)

    async def create_notification(
        self,
        user_id: UUID,
        type: NotificationType | int,
        title: str,
        message: str,
        action_url: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> UserNotification:
        type_val = type.value if hasattr(type, 'value') else type
        notification = UserNotification(
            user_id=user_id,
            type=type_val,
            title=title,
            message=message,
            action_url=action_url,
            metadata_json=metadata or {}
        )
        self.db.add(notification)
        await self.db.flush()
        return notification
