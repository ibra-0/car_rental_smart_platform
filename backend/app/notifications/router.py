from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.auth.dependencies import CurrentUser
from app.db import get_db
from app.notifications.models import Notification
from app.notifications.schemas import NotificationList, NotificationResponse

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=NotificationList)
def list_notifications(user: CurrentUser, db: Session = Depends(get_db)):
    statement = select(Notification).where(Notification.user_id == user.id)
    return {
        "items": db.scalars(
            statement.order_by(Notification.created_at.desc(), Notification.id.desc())
        ).all(),
        "unread_count": db.scalar(
            select(func.count()).where(
                Notification.user_id == user.id, Notification.is_read.is_(False)
            )
        ),
    }


@router.patch("/{notification_id}/read", response_model=NotificationResponse)
def mark_read(notification_id: int, user: CurrentUser, db: Session = Depends(get_db)):
    item = db.scalar(
        select(Notification).where(
            Notification.id == notification_id, Notification.user_id == user.id
        )
    )
    if item is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    item.is_read = True
    db.commit()
    db.refresh(item)
    return item


@router.post("/read-all", status_code=204)
def mark_all_read(user: CurrentUser, db: Session = Depends(get_db)):
    db.execute(update(Notification).where(Notification.user_id == user.id).values(is_read=True))
    db.commit()
    return Response(status_code=204)
