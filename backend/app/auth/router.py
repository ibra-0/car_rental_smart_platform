from time import time

import jwt
from fastapi import APIRouter, Depends, HTTPException, Query, Request, Response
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
from app.auth.security import SESSION_SECONDS, create_token, password_hash, read_session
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
def login(
    data: Credentials, request: Request, response: Response, db: Session = Depends(get_db)
) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == data.email))
    if user is None or not password_hash.verify(data.password, user.password_hash):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    expires_at = int(time()) + SESSION_SECONDS
    response.headers["Cache-Control"] = "no-store"
    response.set_cookie(
        "driverent_session",
        create_token(user.id, session=True, expires_at=expires_at),
        max_age=SESSION_SECONDS,
        path=request.url_for("restore_session").path,
        httponly=True,
        secure=request.url.scheme == "https"
        or request.url.hostname not in {"localhost", "127.0.0.1"},
        samesite="strict",
    )
    return TokenResponse(access_token=create_token(user.id, expires_at=expires_at))


@router.get("/session")
def restore_session(
    request: Request, response: Response, db: Session = Depends(get_db)
) -> TokenResponse | None:
    response.headers["Cache-Control"] = "no-store"
    cookie = request.cookies.get("driverent_session")
    if not cookie:
        return None
    try:
        user_id, expires_at = read_session(cookie)
    except (jwt.InvalidTokenError, ValueError):
        return None
    if db.get(User, user_id) is None:
        return None
    return TokenResponse(
        access_token=create_token(user_id, expires_at=expires_at),
        expires_in=max(0, expires_at - int(time())),
    )


@router.delete("/session", status_code=204)
def logout(request: Request, response: Response) -> None:
    response.delete_cookie(
        "driverent_session", path=request.url.path, httponly=True, samesite="strict"
    )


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
