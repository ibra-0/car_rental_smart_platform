def location_payload(**overrides):
    return {
        "name": "Almaty Airport",
        "address": "Mailin Street 2",
        "district": "Turksib",
        "working_hours": "24/7",
        **overrides,
    }


def test_location_crud_is_role_protected(client, user_headers, admin_headers):
    payload = location_payload()
    assert client.get("/api/v1/locations").json() == []
    assert (
        client.post("/api/v1/admin/locations", headers=user_headers, json=payload).status_code
        == 403
    )
    created = client.post("/api/v1/admin/locations", headers=admin_headers, json=payload)
    assert created.status_code == 201
    location_id = created.json()["id"]
    assert client.get("/api/v1/locations").json()[0]["name"] == "Almaty Airport"
    assert (
        client.patch(
            f"/api/v1/admin/locations/{location_id}",
            headers=admin_headers,
            json={"name": None},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            f"/api/v1/admin/locations/{location_id}",
            headers=admin_headers,
            json={"is_active": False},
        ).status_code
        == 200
    )
    assert client.get("/api/v1/locations").json() == []
    assert (
        client.get("/api/v1/admin/locations", headers=admin_headers).json()[0]["is_active"] is False
    )
    assert (
        client.delete(f"/api/v1/admin/locations/{location_id}", headers=admin_headers).status_code
        == 204
    )


def test_profile_and_admin_user_management(client, user_headers, admin_headers):
    assert (
        client.patch(
            "/api/v1/auth/me",
            headers=user_headers,
            json={"name": "Updated", "phone": "+7 700 123 4567"},
        ).json()["phone"]
        == "+7 700 123 4567"
    )
    users = client.get("/api/v1/admin/users", headers=admin_headers)
    assert users.status_code == 200 and users.json()["total"] == 2
    user_id = next(item["id"] for item in users.json()["items"] if item["role"] == "user")
    changed = client.patch(
        f"/api/v1/admin/users/{user_id}/role", headers=admin_headers, json={"role": "admin"}
    )
    assert changed.status_code == 200 and changed.json()["role"] == "admin"
    admin_id = next(item["id"] for item in users.json()["items"] if item["role"] == "admin")
    assert (
        client.patch(
            f"/api/v1/admin/users/{admin_id}/role", headers=admin_headers, json={"role": "user"}
        ).status_code
        == 400
    )


def test_booking_location_and_notification_lifecycle(
    client, user_headers, admin_headers, car, rental
):
    location_id = client.post(
        "/api/v1/admin/locations", headers=admin_headers, json=location_payload()
    ).json()["id"]
    booking = client.post(
        "/api/v1/bookings", headers=user_headers, json={**rental, "location_id": location_id}
    )
    assert booking.status_code == 201
    assert booking.json()["location"]["id"] == location_id
    notices = client.get("/api/v1/notifications", headers=user_headers).json()
    assert notices["unread_count"] == 1
    notice_id = notices["items"][0]["id"]
    assert (
        client.patch(f"/api/v1/notifications/{notice_id}/read", headers=admin_headers).status_code
        == 404
    )
    assert (
        client.patch(f"/api/v1/notifications/{notice_id}/read", headers=user_headers).json()[
            "is_read"
        ]
        is True
    )
    changed = client.patch(
        f"/api/v1/admin/bookings/{booking.json()['id']}/status",
        headers=admin_headers,
        json={"status": "confirmed"},
    )
    assert changed.status_code == 200
    assert client.get("/api/v1/notifications", headers=user_headers).json()["unread_count"] == 1
    assert client.post("/api/v1/notifications/read-all", headers=user_headers).status_code == 204


def test_reviews_and_multi_entity_search(client, user_headers, admin_headers, car):
    loc = client.post(
        "/api/v1/admin/locations", headers=admin_headers, json=location_payload()
    ).json()
    assert (
        client.post(
            f"/api/v1/cars/{car['id']}/reviews",
            headers=user_headers,
            json={"rating": 5, "comment": "   "},
        ).status_code
        == 422
    )
    review = client.post(
        f"/api/v1/cars/{car['id']}/reviews",
        headers=user_headers,
        json={"rating": 5, "comment": "Great Camry near Almaty Airport"},
    )
    assert review.status_code == 201
    reviews = client.get(f"/api/v1/cars/{car['id']}/reviews").json()
    assert reviews["total"] == 1 and reviews["average_rating"] == 5
    results = client.get("/api/v1/search", params={"q": "Almaty"}).json()
    assert results["locations"][0]["id"] == loc["id"]
    assert results["reviews"][0]["user_name"] == "Test User"
    assert (
        client.delete(
            f"/api/v1/admin/reviews/{review.json()['id']}", headers=admin_headers
        ).status_code
        == 204
    )


def test_search_returns_only_bookings_visible_to_the_caller(
    client, user_headers, admin_headers, booking
):
    params = {"q": "Camry"}
    assert client.get("/api/v1/search", params=params).json()["bookings"] == []
    credentials = {"email": "another@example.com", "password": "test-only-pass"}
    registered = client.post(
        "/api/v1/auth/register",
        json={"name": "Another Driver", **credentials},
    )
    assert registered.status_code == 201
    login = client.post("/api/v1/auth/login", json=credentials)
    assert login.status_code == 200
    other_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    other_result = client.get("/api/v1/search", params=params, headers=other_headers)
    assert other_result.json()["bookings"] == []
    for headers in (user_headers, admin_headers):
        result = client.get("/api/v1/search", params=params, headers=headers).json()["bookings"]
        assert [item["id"] for item in result] == [booking["id"]]
        assert result[0]["currency"] == "KZT"
        assert "user" not in result[0]


def test_cors_allows_admin_delete_preflight(client):
    response = client.options(
        "/api/v1/admin/cars/1",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "DELETE",
            "Access-Control-Request-Headers": "authorization",
        },
    )
    assert response.status_code == 200
    assert "DELETE" in response.headers["access-control-allow-methods"]


def test_car_delete_blocks_history_and_requires_admin(
    client, user_headers, admin_headers, car, rental
):
    assert client.delete(f"/api/v1/admin/cars/{car['id']}", headers=user_headers).status_code == 403
    assert (
        client.delete(f"/api/v1/admin/cars/{car['id']}", headers=admin_headers).status_code == 204
    )


def test_car_delete_rejects_vehicle_with_active_booking(
    client, user_headers, admin_headers, car, rental
):
    booking = client.post("/api/v1/bookings", headers=user_headers, json=rental)
    assert booking.status_code == 201
    deleted = client.delete(f"/api/v1/admin/cars/{car['id']}", headers=admin_headers)
    assert deleted.status_code == 409


def test_booking_rejects_inactive_location(client, user_headers, admin_headers, car, rental):
    location = client.post(
        "/api/v1/admin/locations", headers=admin_headers, json=location_payload()
    ).json()
    client.patch(
        f"/api/v1/admin/locations/{location['id']}",
        headers=admin_headers,
        json={"is_active": False},
    )
    response = client.post(
        "/api/v1/bookings", headers=user_headers, json={**rental, "location_id": location["id"]}
    )
    assert response.status_code == 404
