from sqlalchemy.orm import Session

from app.bookings.models import Booking
from app.notifications.models import Notification


def notify_booking(db: Session, booking: Booking, title: str, message: str) -> None:
    db.add(
        Notification(
            user_id=booking.user_id,
            booking_id=booking.id,
            title=title,
            message=message,
        )
    )
