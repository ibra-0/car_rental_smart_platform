from time import time

import jwt
from pwdlib import PasswordHash

from app.config import get_settings

password_hash = PasswordHash.recommended()
SESSION_SECONDS = 3600


def create_token(user_id: int, *, session: bool = False, expires_at: int | None = None) -> str:
    now = int(time())
    claims = {"sub": str(user_id), "iat": now, "exp": expires_at or now + SESSION_SECONDS}
    if session:
        claims["aud"] = "browser-session"
    return jwt.encode(claims, get_settings().jwt_secret.get_secret_value(), algorithm="HS256")


def read_session(cookie: str) -> tuple[int, int]:
    claims = jwt.decode(
        cookie,
        get_settings().jwt_secret.get_secret_value(),
        algorithms=["HS256"],
        audience="browser-session",
        options={"require": ["sub", "iat", "exp"]},
    )
    return int(claims["sub"]), int(claims["exp"])
