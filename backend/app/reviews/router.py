from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.auth.dependencies import AdminUser, CurrentUser
from app.cars.models import Car
from app.db import get_db
from app.reviews.models import Review
from app.reviews.schemas import ReviewCreate, ReviewList, ReviewResponse

router = APIRouter(tags=["reviews"])
admin_router = APIRouter(prefix="/admin/reviews", tags=["admin reviews"])


def response(review: Review) -> dict:
    return {
        "id": review.id,
        "user_id": review.user_id,
        "user_name": review.user.name,
        "car_id": review.car_id,
        "booking_id": review.booking_id,
        "rating": review.rating,
        "comment": review.comment,
        "created_at": review.created_at,
        "car_title": f"{review.car.brand} {review.car.model}",
    }


@router.get("/cars/{car_id}/reviews", response_model=ReviewList)
def list_reviews(car_id: int, db: Session = Depends(get_db)):
    if db.get(Car, car_id) is None:
        raise HTTPException(status_code=404, detail="Car not found")
    items = db.scalars(
        select(Review).where(Review.car_id == car_id).order_by(Review.created_at.desc())
    ).all()
    average = db.scalar(select(func.avg(Review.rating)).where(Review.car_id == car_id))
    return {
        "items": [response(item) for item in items],
        "average_rating": average,
        "total": len(items),
    }


@router.post("/cars/{car_id}/reviews", response_model=ReviewResponse, status_code=201)
def create_review(
    car_id: int, data: ReviewCreate, user: CurrentUser, db: Session = Depends(get_db)
):
    car = db.get(Car, car_id, with_for_update={"read": True})
    if car is None or not car.is_active:
        raise HTTPException(status_code=404, detail="Car not found")
    review = Review(user_id=user.id, car_id=car_id, rating=data.rating, comment=data.comment)
    db.add(review)
    db.commit()
    db.refresh(review)
    return response(review)


@admin_router.delete("/{review_id}", status_code=204)
def delete_review(review_id: int, admin: AdminUser, db: Session = Depends(get_db)):
    review = db.get(Review, review_id)
    if review is None:
        raise HTTPException(status_code=404, detail="Review not found")
    db.delete(review)
    db.commit()
    return Response(status_code=204)
