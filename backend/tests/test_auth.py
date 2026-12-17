from datetime import UTC, datetime, timedelta

import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth.models import Role, User
from app.auth.security import password_hash
from app.cli import create_admin
from app.config import get_settings

SIGNUP = {"name": "Alice", "email": "Alice@Example.com", "password": "a strong password"}


def test_registration_hashes_password_and_normalizes_email(client, engine):
    response = client.post("/api/v1/auth/register", json=SIGNUP)
    assert response.status_code == 201
    assert response.json()["role"] == "user"
    assert response.json()["email"] == "alice@example.com"
    assert "password_hash" not in response.json()
    with Session(engine) as db:
        user = db.scalar(select(User))
        assert user.password_hash != SIGNUP["password"]
        assert password_hash.verify(SIGNUP["password"], user.password_hash)
    assert client.post("/api/v1/auth/register", json=SIGNUP).status_code == 409


def test_registration_cannot_choose_role(client):
    assert client.post("/api/v1/auth/register", json={**SIGNUP, "role": "admin"}).status_code == 422


def test_login_and_profile(client, user_headers):
    response = client.get("/api/v1/auth/me", headers=user_headers)
    assert response.status_code == 200
    assert response.json()["email"] == "user@example.com"
    assert client.get("/api/v1/auth/me").status_code == 401
    for email in ["user@example.com", "absent@example.com"]:
        response = client.post(
            "/api/v1/auth/login", json={"email": email, "password": "incorrect-password"}
        )
        assert response.status_code == 401


def test_invalid_and_expired_tokens(client, user_headers):
    now = datetime.now(UTC)
    token = jwt.encode(
        {"sub": "1", "iat": now - timedelta(hours=2), "exp": now - timedelta(hours=1)},
        get_settings().jwt_secret.get_secret_value(),
        algorithm="HS256",
    )
    for invalid_token in [token, "invalid-token"]:
        assert (
            client.get(
                "/api/v1/auth/me", headers={"Authorization": f"Bearer {invalid_token}"}
            ).status_code
            == 401
        )


def test_create_admin_uses_environment(client, engine, monkeypatch):
    monkeypatch.setenv("ADMIN_PASSWORD", "admin-secret-password")
    create_admin("Owner@Example.com", "Owner")
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "owner@example.com", "password": "admin-secret-password"},
    )
    assert response.status_code == 200
    with Session(engine) as db:
        assert db.scalar(select(User)).role == Role.ADMIN


def test_browser_session_restores_until_original_expiry_and_logs_out(
    client, user_headers, monkeypatch
):
    client.base_url = "https://testserver"
    session = "/api/v1/auth/session"
    cookie = next(c for c in client.cookies.jar if c.name == "driverent_session")
    assert cookie.secure and cookie.path == session
    assert cookie.has_nonstandard_attr("HttpOnly")
    assert cookie.get_nonstandard_attr("SameSite") == "strict"
    key = get_settings().jwt_secret.get_secret_value()
    original = jwt.decode(user_headers["Authorization"].split()[1], key, algorithms=["HS256"])
    monkeypatch.setattr("app.auth.router.time", lambda: original["iat"] + 300)
    response = client.get(session, headers={"Origin": "http://localhost:5173"})
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["access-control-allow-credentials"] == "true"
    assert response.json()["expires_in"] == 3300
    token = response.json()["access_token"]
    assert jwt.decode(token, key, algorithms=["HS256"])["exp"] == original["exp"]
    headers = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 200
    assert client.delete(session).status_code == 204
    assert client.get(session).json() is None


def test_session_ignores_expired_or_invalid_cookies(client):
    now = datetime.now(UTC)
    expired = jwt.encode(
        {"sub": "1", "aud": "browser-session", "iat": now - timedelta(hours=2), "exp": now},
        get_settings().jwt_secret.get_secret_value(),
        algorithm="HS256",
    )
    for cookie in [expired, "invalid"]:
        client.cookies.set("driverent_session", cookie)
        response = client.get("/api/v1/auth/session")
        assert response.status_code == 200
        assert response.json() is None
