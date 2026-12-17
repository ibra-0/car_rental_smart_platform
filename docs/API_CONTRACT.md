# DriveRent API Contract (Frontend ↔ Backend)

Base URL: `VITE_API_BASE_URL` (default local: `http://localhost:8010/api/v1`).
Authentication uses `Authorization: Bearer <access_token>` for API requests. The bearer token stays in React memory. Login also sets a scoped HttpOnly session cookie so the frontend can restore the session after a page reload. The cookie expires with the one-hour bearer token and is sent only to `/api/v1/auth/session`.
Timestamps: ISO-8601 with explicit timezone offset (`Asia/Almaty`, `+05:00`).

---

## Already Implemented in `backend/`

- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET /cars`, `GET /cars/{id}`
- `POST /bookings/quote`, `POST /bookings`, `GET /bookings`, `GET /bookings/{id}`, `POST /bookings/{id}/cancel`
- `POST /recommendations`
- `GET /admin/cars`, `POST /admin/cars`, `PATCH /admin/cars/{id}`
- `GET /admin/bookings`, `PATCH /admin/bookings/{id}/status`, `GET /admin/stats`

---

## New Endpoints Required from Student 2 (Backend) for Exam Requirements

### 1. CORS & Admin Vehicle Delete
- Add `"DELETE"` to `CORSMiddleware(allow_methods=["GET", "POST", "PATCH", "DELETE"])` in `backend/app/main.py`.
- `DELETE /api/v1/admin/cars/{car_id}` (admin only) -> `204 No Content`. Return `409 Conflict` if the car has active (`pending` or `confirmed`) bookings.

### 2. User Profile & Admin User Management
- Add nullable `phone: String(32)` column to `users` table (returned in `GET /auth/me` as `phone`).
- `PATCH /api/v1/auth/me` (authenticated):
  - Body: `{"name": "Alex", "phone": "+7 700 123 4567"}`
  - Returns updated `UserResponse`.
- `GET /api/v1/admin/users?limit=50&offset=0` (admin only) -> `Page[UserResponse]`.
- `PATCH /api/v1/admin/users/{user_id}/role` (admin only):
  - Body: `{"role": "admin" | "user"}` (reject self-demotion with `400`).

### 3. Pickup Locations (`locations` table — Entity #4)
- Table `locations`: `id` PK, `name`, `address`, `district`, `working_hours`, `phone`, `is_active`.
- Add nullable `location_id` FK -> `locations.id` to `bookings` table; accept optional `location_id` in `POST /bookings` and include nested `location` in `BookingResponse`.
- Endpoints:
  - `GET /api/v1/locations` -> `LocationResponse[]` (active only)
  - `GET /api/v1/admin/locations` -> `LocationResponse[]` (all)
  - `POST /api/v1/admin/locations` -> `201 LocationResponse`
  - `PATCH /api/v1/admin/locations/{id}` -> `LocationResponse`
  - `DELETE /api/v1/admin/locations/{id}` -> `204 No Content`

### 4. Vehicle Reviews (`reviews` table — Entity #5)
- Table `reviews`: `id` PK, `user_id` FK -> `users.id`, `car_id` FK -> `cars.id`, `booking_id` FK -> `bookings.id` (nullable), `rating` (int 1..5), `comment` (text), `created_at`.
- Endpoints:
  - `GET /api/v1/cars/{car_id}/reviews` -> `{"items": [...], "average_rating": 4.8, "total": 5}`
    - Each item: `{"id", "user_id", "user_name", "car_id", "booking_id", "rating", "comment", "created_at", "car_title"}`
  - `POST /api/v1/cars/{car_id}/reviews` (authenticated):
    - Body: `{"rating": 5, "comment": "Great car!"}` -> `201 ReviewResponse`
  - `DELETE /api/v1/admin/reviews/{review_id}` (admin only) -> `204 No Content`.

### 5. Notifications (`notifications` table — Entity #6)
- Table `notifications`: `id` PK, `user_id` FK -> `users.id`, `booking_id` FK -> `bookings.id` (nullable), `title`, `message`, `is_read` (bool, default false), `created_at`.
- Auto-create notification when booking is created, cancelled, or status updated by admin.
- Endpoints (authenticated):
  - `GET /api/v1/notifications` -> `{"items": [...], "unread_count": 2}`
  - `PATCH /api/v1/notifications/{id}/read` -> updated `NotificationResponse`
  - `POST /api/v1/notifications/read-all` -> `204 No Content`

### 6. Global Multi-Entity Search (Search Requirement — 3+ entity types)
- `GET /api/v1/search?q=<query>&limit=6` (public, optional Bearer token):
  - Searches `cars` (brand/model/car_class/description), `locations` (name/address/district), `reviews` (comment/car title), and `bookings` (if authenticated: user's bookings, or all bookings for admin).
  - Response:
    ```json
    {
      "query": "camry",
      "cars": [],
      "locations": [],
      "reviews": [],
      "bookings": []
    }
    ```
