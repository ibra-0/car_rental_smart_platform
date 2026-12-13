from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import OperationalError
from sqlalchemy.orm import Session

from app.auth.router import admin_router as admin_users_router
from app.auth.router import router as auth_router
from app.bookings.admin import router as admin_bookings_router
from app.bookings.router import router as bookings_router
from app.cars.router import admin_router as admin_cars_router
from app.cars.router import router as cars_router
from app.config import get_settings
from app.db import get_db
from app.locations.router import admin_router as admin_locations_router
from app.locations.router import router as locations_router
from app.notifications.router import router as notifications_router
from app.recommendations.router import router as recommendations_router
from app.reviews.router import admin_router as admin_reviews_router
from app.reviews.router import router as reviews_router
from app.search.router import router as search_router

app = FastAPI(title="DriveRent API", version="0.1.0")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(bookings_router, prefix="/api/v1")
app.include_router(admin_bookings_router, prefix="/api/v1")
app.include_router(recommendations_router, prefix="/api/v1")
app.include_router(cars_router, prefix="/api/v1")
app.include_router(admin_cars_router, prefix="/api/v1")
app.include_router(admin_users_router, prefix="/api/v1")
app.include_router(locations_router, prefix="/api/v1")
app.include_router(admin_locations_router, prefix="/api/v1")
app.include_router(reviews_router, prefix="/api/v1")
app.include_router(admin_reviews_router, prefix="/api/v1")
app.include_router(notifications_router, prefix="/api/v1")
app.include_router(search_router, prefix="/api/v1")
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health", tags=["health"])
def health(db: Session = Depends(get_db)) -> dict[str, str]:
    try:
        db.execute(text("SELECT 1"))
    except OperationalError as exc:
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return {"status": "ok"}
