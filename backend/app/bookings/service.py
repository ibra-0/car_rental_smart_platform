from datetime import UTC, datetime

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.bookings.availability import available_cars
from app.bookings.models import BLOCKING_STATUSES, Booking, BookingStatus
from app.bookings.pricing import calculate_price
from app.bookings.schemas import BookingRequest
from app.cars.models import Car
from app.locations.models import Location
from app.notifications.service import notify_booking


def rental_car(db: Session, data: BookingRequest, *, lock: bool = False) -> Car:
    statement = select(Car).where(Car.id == data.car_id, Car.is_active.is_(True))
    if lock:
        statement = statement.with_for_update()
    car = db.scalar(statement)
    if car is None:
        raise HTTPException(status_code=404, detail="Car not found")
    if db.scalar(available_cars(data.starts_at, data.ends_at).where(Car.id == car.id)) is None:
        raise HTTPException(status_code=409, detail="Car unavailable for the selected period")
    return car


def create_booking(db: Session, data: BookingRequest, user_id: int) -> Booking:
    if data.location_id is not None:
        location = db.get(Location, data.location_id, with_for_update={"read": True})
        if location is None or not location.is_active:
            raise HTTPException(status_code=404, detail="Active pickup location not found")
    car = rental_car(db, data, lock=True)
    price = calculate_price(data.starts_at, data.ends_at, car.hourly_price, car.daily_price)
    booking = Booking(
        user_id=user_id,
        **data.model_dump(),
        **price.model_dump(exclude={"currency"}),
    )
    db.add(booking)
    try:
        db.flush()
        notify_booking(
            db,
            booking,
            "Booking received",
            f"Your {car.brand} {car.model} reservation #{booking.id} is pending.",
        )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if exc.orig.sqlstate != "23P01":
            raise
        raise HTTPException(
            status_code=409, detail="Car unavailable for the selected period"
        ) from exc
    db.refresh(booking)
    return booking


ADMIN_TRANSITIONS = {
    BookingStatus.PENDING: {BookingStatus.CONFIRMED, BookingStatus.REJECTED},
    BookingStatus.CONFIRMED: {BookingStatus.CANCELLED, BookingStatus.COMPLETED},
}


def update_status(
    db: Session, booking: Booking, status: BookingStatus, *, by_customer: bool = False
) -> Booking:
    now = datetime.now(UTC)
    if by_customer:
        if booking.status not in BLOCKING_STATUSES or booking.starts_at <= now:
            raise HTTPException(status_code=409, detail="This booking can no longer be cancelled")
        status = BookingStatus.CANCELLED
    else:
        if status not in ADMIN_TRANSITIONS.get(booking.status, set()):
            raise HTTPException(status_code=409, detail="Invalid booking status transition")
        if status == BookingStatus.COMPLETED and booking.ends_at > now:
            raise HTTPException(status_code=409, detail="Rental has not ended yet")
    booking.status = status
    title = "Booking updated"
    if status == BookingStatus.CANCELLED:
        title = "Booking cancelled"
    notify_booking(
        db,
        booking,
        title,
        f"Your reservation #{booking.id} status is now {status.value}.",
    )
    db.commit()
    db.refresh(booking)
    return booking
