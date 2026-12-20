from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.bookings.availability import available_cars
from app.bookings.pricing import calculate_price
from app.bookings.schemas import QuoteResponse
from app.cars.models import Car, CarClass
from app.cars.schemas import CarResponse, Money
from app.common import OutputModel, RentalPeriod
from app.db import get_db
from app.locations.models import Location
from app.recommendations.extraction import TripFilters, TripPrompt, extract_trip

router = APIRouter(prefix="/recommendations", tags=["recommendations"])


class RecommendationRequest(RentalPeriod):
    daily_budget: Money | None
    preferred_class: CarClass


class RecommendationResponse(OutputModel):
    car: CarResponse
    quote: QuoteResponse
    reasons: list[str]


@router.post("", response_model=list[RecommendationResponse])
def recommend(data: RecommendationRequest, db: Session = Depends(get_db)):
    query = available_cars(data.starts_at, data.ends_at)
    if data.daily_budget is not None:
        query = query.where(Car.daily_price <= data.daily_budget)
    results = []
    for car in db.scalars(query):
        price = calculate_price(data.starts_at, data.ends_at, car.hourly_price, car.daily_price)
        reasons = ["Available for the selected dates"]
        if data.daily_budget is not None:
            reasons.insert(0, "Within daily budget")
        if car.car_class == data.preferred_class:
            reasons.append("Matches preferred class")
        if price.discount_percent:
            reasons.append("Long-term rental discount applied")
        results.append(
            RecommendationResponse(
                car=CarResponse.model_validate(car),
                quote=QuoteResponse(
                    car_id=car.id,
                    starts_at=data.starts_at,
                    ends_at=data.ends_at,
                    **price.model_dump(),
                ),
                reasons=reasons,
            )
        )
    results.sort(
        key=lambda result: (
            result.car.car_class != data.preferred_class,
            result.quote.total_price,
            result.car.id,
        )
    )
    return results[:5]


@router.post("/extract")
def extract(data: TripPrompt, db: Session = Depends(get_db)) -> TripFilters:
    with db.begin():
        points = select(Location.id, Location.name).where(Location.is_active.is_(True))
        locations = dict(db.execute(points).all())
    return extract_trip(data.text, locations)
