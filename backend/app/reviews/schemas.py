from datetime import datetime
from typing import Annotated

from pydantic import Field, StringConstraints

from app.common import InputModel, OutputModel


class ReviewCreate(InputModel):
    rating: int = Field(ge=1, le=5)
    comment: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=4000)]


class ReviewResponse(OutputModel):
    id: int
    user_id: int
    user_name: str
    car_id: int
    booking_id: int | None
    rating: int
    comment: str
    created_at: datetime
    car_title: str


class ReviewList(OutputModel):
    items: list[ReviewResponse]
    average_rating: float | None
    total: int
