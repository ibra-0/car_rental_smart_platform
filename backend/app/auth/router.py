from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.auth.dependencies import AdminUser, CurrentUser
from app.auth.models import User
from app.auth.schemas import (
    Credentials,
    ProfileUpdate,
    RegisterRequest,
    RoleUpdate,
    TokenResponse,
    UserResponse,
)
from app.auth.security import create_token, password_hash
from app.common import Page, Pagination
from app.db import get_db

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=201)
def register(data: RegisterRequest, db: Session = Depends(get_db)) -> User:
    user = User(name=data.name, email=data.email, password_hash=password_hash.hash(data.password))
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        if exc.orig.sqlstate != "23505":
            raise
        raise HTTPException(status_code=409, detail="Email already registered") from exc
    db.refresh(user)
    return user


@router.post("/login", response_model=TokenResponse)
def login(data: Credentials, db: Session = Depends(get_db)) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == data.email))
    if user is None or not password_hash.verify(data.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return TokenResponse(access_token=create_token(user.id))


@router.get("/me", response_model=UserResponse)
def me(user: CurrentUser) -> User:
    return user


@router.patch("/me", response_model=UserResponse)
def update_me(data: ProfileUpdate, user: CurrentUser, db: Session = Depends(get_db)) -> User:
    user.name = data.name
    user.phone = data.phone
    db.commit()
    db.refresh(user)
    return user


admin_router = APIRouter(prefix="/admin/users", tags=["admin users"])


@admin_router.get("", response_model=Page[UserResponse])
def list_users(admin: AdminUser, pagination: Pagination = Query(), db: Session = Depends(get_db)):
    statement = select(User)
    return {
        "items": db.scalars(
            statement.order_by(User.id).limit(pagination.limit).offset(pagination.offset)
        ).all(),
        "total": db.scalar(select(func.count()).select_from(User)),
        **pagination.model_dump(),
    }


@admin_router.patch("/{user_id}/role", response_model=UserResponse)
def update_user_role(
    user_id: int, data: RoleUpdate, admin: AdminUser, db: Session = Depends(get_db)
):
    if user_id == admin.id and data.role != admin.role:
        raise HTTPException(status_code=400, detail="Administrators cannot change their own role")
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    user.role = data.role
    db.commit()
    db.refresh(user)
    return user
