from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.dependencies import AdminUser
from app.db import get_db
from app.locations.models import Location
from app.locations.schemas import LocationCreate, LocationResponse, LocationUpdate

router = APIRouter(prefix="/locations", tags=["locations"])
admin_router = APIRouter(prefix="/admin/locations", tags=["admin locations"])


@router.get("", response_model=list[LocationResponse])
def list_locations(db: Session = Depends(get_db)):
    return db.scalars(
        select(Location).where(Location.is_active.is_(True)).order_by(Location.name, Location.id)
    ).all()


@admin_router.get("", response_model=list[LocationResponse])
def admin_locations(admin: AdminUser, db: Session = Depends(get_db)):
    return db.scalars(select(Location).order_by(Location.name, Location.id)).all()


@admin_router.post("", response_model=LocationResponse, status_code=201)
def create_location(data: LocationCreate, admin: AdminUser, db: Session = Depends(get_db)):
    location = Location(**data.model_dump())
    db.add(location)
    db.commit()
    db.refresh(location)
    return location


@admin_router.patch("/{location_id}", response_model=LocationResponse)
def update_location(
    location_id: int, data: LocationUpdate, admin: AdminUser, db: Session = Depends(get_db)
):
    location = db.get(Location, location_id)
    if location is None:
        raise HTTPException(status_code=404, detail="Location not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(location, key, value)
    db.commit()
    db.refresh(location)
    return location


@admin_router.delete("/{location_id}", status_code=204)
def delete_location(location_id: int, admin: AdminUser, db: Session = Depends(get_db)):
    location = db.get(Location, location_id, with_for_update=True)
    if location is None:
        raise HTTPException(status_code=404, detail="Location not found")
    if location.bookings:
        raise HTTPException(
            status_code=409, detail="Location has booking history and cannot be deleted"
        )
    db.delete(location)
    db.commit()
    return Response(status_code=204)
