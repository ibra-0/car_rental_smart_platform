# Architecture and rental rules

One synchronous FastAPI application uses SQLAlchemy sessions and PostgreSQL.
Alembic owns the schema; the application never calls `create_all` on startup.

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : places
    CARS ||--o{ BOOKINGS : reserves
    LOCATIONS o|--o{ BOOKINGS : pickup_at
    USERS ||--o{ REVIEWS : writes
    CARS ||--o{ REVIEWS : receives
    BOOKINGS o|--o{ REVIEWS : relates_to
    USERS ||--o{ NOTIFICATIONS : receives
    BOOKINGS o|--o{ NOTIFICATIONS : triggers
    USERS {
        int id PK
        string name
        string email UK
        string phone
        string password_hash
        string role
        timestamptz created_at
    }
    CARS {
        int id PK
        string brand
        string model
        int year
        string car_class
        string transmission
        int seats
        text description
        string image_url
        int hourly_price
        int daily_price
        boolean is_active
    }
    BOOKINGS {
        int id PK
        int user_id FK
        int car_id FK
        int location_id FK
        timestamptz starts_at
        timestamptz ends_at
        string status
        int billed_hours
        int hourly_price
        int daily_price
        bigint subtotal
        int discount_percent
        bigint total_price
        timestamptz created_at
    }
    LOCATIONS {
        int id PK
        string name
        string address
        string district
        string working_hours
        string phone
        boolean is_active
    }
    REVIEWS {
        int id PK
        int user_id FK
        int car_id FK
        int booking_id FK
        int rating
        text comment
        timestamptz created_at
    }
    NOTIFICATIONS {
        int id PK
        int user_id FK
        int booking_id FK
        string title
        text message
        boolean is_read
        timestamptz created_at
    }
```

## Pricing

1. Round the exact duration up to whole hours.
2. Charge complete 24-hour blocks at the daily rate.
3. Charge remaining hours at the hourly rate, capped at one daily rate.
4. Apply 10% for an actual duration of at least 7 days, or 20% for at least 30 days.
5. Round once to whole KZT, half up. Integer arithmetic avoids floating-point money errors.

Rounding a duration up to 168 hours does not qualify it for the seven-day discount
unless the actual duration reaches seven days. Long-term rental uses discounted daily
rates; no separate calendar-month pricing exists.

The same pure function powers quotes, booking snapshots, and recommendations. Saved rates
and totals do not change when administrators edit the car. Totals use `bigint` in PostgreSQL.

## Concurrency

The overlap rule is `existing.start < requested.end AND existing.end > requested.start`.
Intervals are half-open. The PostgreSQL `btree_gist` extension enables an exclusion
constraint on `(car_id, tstzrange(starts_at, ends_at, '[)'))` for pending/confirmed rows.

Creation checks the optional pickup location, locks the car while reading its active flag and
current rates, rechecks availability and commits the booking and its notification together.
The database constraint independently rejects conflicting writes,
including writes outside the API. Exclusion violations become HTTP 409; other unexpected
database errors remain errors.

Status changes lock the booking row before validating the transition and add a notification in
the same transaction. Cancelled, rejected and completed bookings stay in history.
Vehicle and location deletion preserves referenced booking history.

## Boundaries

Users authenticate with a 60-minute HS256 JWT; the role is read from PostgreSQL each time.
Passwords use Argon2. Credentials and environment files are never committed.
Photos are URL fields. Payments, document verification, email, GPS, refresh tokens,
background jobs and ML training are outside this MVP.
