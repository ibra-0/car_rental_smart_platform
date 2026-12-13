from datetime import datetime

from app.common import OutputModel


class NotificationResponse(OutputModel):
    id: int
    user_id: int
    booking_id: int | None
    title: str
    message: str
    is_read: bool
    created_at: datetime


class NotificationList(OutputModel):
    items: list[NotificationResponse]
    unread_count: int
