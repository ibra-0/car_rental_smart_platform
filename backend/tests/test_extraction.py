import json
from collections import deque

import httpx
import pytest
from pydantic import SecretStr

from app.config import get_settings
from app.recommendations import extraction

PATH = "/api/v1/recommendations/extract"
PROMPT = {"text": "Airport pickup on December 21 at noon for two days"}


@pytest.fixture
def fields(monkeypatch):
    result = {
        "start": "2099-12-21T12:00",
        "end": None,
        "duration_minutes": 2880,
        "daily_budget": None,
        "preferred_class": "comfort",
        "location_id": None,
    }

    def generate(url, **kwargs):
        assert kwargs["json"]["contents"][0]["parts"][0]["text"] == PROMPT["text"]
        content = {"parts": [{"text": json.dumps(result)}]}
        return httpx.Response(
            200, json={"candidates": [{"content": content}]}, request=httpx.Request("POST", url)
        )

    monkeypatch.setattr(get_settings(), "gemini_api_key", SecretStr("test"))
    monkeypatch.setattr(extraction, "recent_requests", deque(maxlen=12))
    monkeypatch.setattr(httpx, "post", generate)
    return result


def test_airport_trip(client, admin_headers, fields):
    airport = client.post(
        "/api/v1/admin/locations",
        headers=admin_headers,
        json=dict(name="Airport", address="Mailin", district="Turksib", working_hours="24/7"),
    ).json()
    fields["location_id"] = airport["id"]
    assert client.post(PATH, json=PROMPT).json() == {
        "starts_at": "2099-12-21T12:00:00+05:00",
        "ends_at": "2099-12-23T12:00:00+05:00",
        "preferred_class": "comfort",
        "daily_budget": None,
        "location_id": airport["id"],
    }
    client.patch(
        f"/api/v1/admin/locations/{airport['id']}", headers=admin_headers, json={"is_active": False}
    )
    assert client.post(PATH, json=PROMPT).status_code == 422


@pytest.mark.parametrize(
    "change, status",
    [
        ({"start": None}, 422),
        ({"start": "2000-01-01T10:00"}, 422),
        ({"duration_minutes": None, "end": "2099-12-20T12:00"}, 422),
        ({"preferred_class": "unknown"}, 502),
        ({"daily_budget": -100}, 502),
    ],
)
def test_invalid_extraction(client, fields, change, status):
    fields.update(change)
    assert client.post(PATH, json=PROMPT).status_code == status


def test_unconfigured_and_busy_finder(client, fields, monkeypatch):
    monkeypatch.setattr(extraction, "recent_requests", deque([extraction.monotonic()], maxlen=1))
    assert client.post(PATH, json=PROMPT).status_code == 429
    monkeypatch.setattr(get_settings(), "gemini_api_key", SecretStr(""))
    assert client.post(PATH, json=PROMPT).status_code == 503
    assert client.post(PATH, json={"text": " "}).status_code == 422
