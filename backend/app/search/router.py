from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import String, cast, or_, select
from sqlalchemy.orm import Session

from app.auth.dependencies import OptionalUser
from app.auth.models import Role
from app.bookings.models import Booking
from app.bookings.schemas import BookingResponse
from app.cars.models import Car
from app.cars.schemas import CarResponse
from app.common import OutputModel
from app.db import get_db
from app.locations.models import Location
from app.locations.schemas import LocationResponse
from app.reviews.models import Review
from app.reviews.router import response as review_response
from app.reviews.schemas import ReviewResponse

router = APIRouter(prefix="/search", tags=["search"])


class SearchResponse(OutputModel):
    query: str
    cars: list[CarResponse]
    locations: list[LocationResponse]
    reviews: list[ReviewResponse]
    bookings: list[BookingResponse]


@router.get("", response_model=SearchResponse)
def search(
    q: str = Query(min_length=1, max_length=100),
    limit: int = Query(default=6, ge=1, le=20),
    user: OptionalUser = None,
    db: Session = Depends(get_db),
):
    query = q.strip()
    if not query:
        raise HTTPException(status_code=422, detail="Search query cannot be blank")
    cars = db.scalars(
        select(Car)
        .where(
            Car.is_active.is_(True),
            or_(
                Car.brand.icontains(query, autoescape=True),
                Car.model.icontains(query, autoescape=True),
                Car.description.icontains(query, autoescape=True),
            ),
        )
        .order_by(Car.id)
        .limit(limit)
    ).all()
    locations = db.scalars(
        select(Location)
        .where(
            Location.is_active.is_(True),
            or_(
                Location.name.icontains(query, autoescape=True),
                Location.address.icontains(query, autoescape=True),
                Location.district.icontains(query, autoescape=True),
            ),
        )
        .order_by(Location.id)
        .limit(limit)
    ).all()
    reviews = (
        db.scalars(
            select(Review)
            .join(Review.car)
            .where(
                or_(
                    Review.comment.icontains(query, autoescape=True),
                    Car.brand.icontains(query, autoescape=True),
                    Car.model.icontains(query, autoescape=True),
                )
            )
            .order_by(Review.created_at.desc())
            .limit(limit)
        )
        .unique()
        .all()
    )
    bookings = []
    if user is not None:
        statement = select(Booking).join(Booking.car)
        if user.role != Role.ADMIN:
            statement = statement.where(Booking.user_id == user.id)
        match = or_(
            cast(Booking.id, String).icontains(query, autoescape=True),
            Booking.status.cast(String).icontains(query, autoescape=True),
            Car.brand.icontains(query, autoescape=True),
            Car.model.icontains(query, autoescape=True),
        )
        bookings = (
            db.scalars(statement.where(match).order_by(Booking.created_at.desc()).limit(limit))
            .unique()
            .all()
        )
    return {
        "query": query,
        "cars": cars,
        "locations": locations,
        "reviews": [review_response(item) for item in reviews],
        "bookings": bookings,
    }
