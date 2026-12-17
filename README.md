# DriveRent

**A Smart Platform for Short-Term and Long-Term Car Rental** — a two-student university Final Project for Almaty, Kazakhstan. The repository contains a React frontend and a FastAPI/PostgreSQL backend.

Student 1: **Razyyev Ibrakhim (24B030181)** — frontend development, UI/UX, responsive layouts, client interactions, frontend testing and integration preparation. Student 2 owns the backend, database, authentication, booking API, business logic and recommendation algorithm.

## Frontend

The React and TypeScript frontend uses Vite, Tailwind CSS, React Router, Lucide and Radix UI. It offers English and Russian interfaces, KZT prices, a vehicle catalog with licensed reference photographs, global search, rental quotes, bookings, reviews, recommendations and role-based administration. The catalog and other application data come from the FastAPI API.

Use Node.js 26 and npm 11 or newer. From the repository root:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. Start the API as described below to browse the catalog or use account and booking features.

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

Playwright uses an installed Google Chrome and intercepts API requests with test fixtures. Use the live HTTP check below to exercise the running API. See the [frontend guide](docs/FRONTEND_GUIDE.md) for routes, configuration and data handling, and the [initial verification report](docs/VERIFICATION.md) for historical results.

## Local review setup

This example uses Vite on port 5173, the API on 8010, and PostgreSQL on 5440. Set the port overrides and frontend API URL in the ignored root `.env`:

```dotenv
API_PORT=8010
POSTGRES_PORT=5440
TEST_POSTGRES_PORT=5434
VITE_API_BASE_URL=http://localhost:8010/api/v1
```

When running Python outside Docker, update the host port in `DATABASE_URL` and `TEST_DATABASE_URL` to match. Docker Compose uses service names internally and keeps port 5432 inside the database containers. The API is bound to loopback for local development.

On the configured local checkout, start both parts with:

```sh
docker compose up -d --wait db api
npm run dev
```

On a first setup, follow the [backend setup guide](docs/BACKEND.md) to configure local secrets, build the image, apply migrations and seed an empty catalog. The seed command refuses a nonempty catalog. Keep the frontend origin in the API's `CORS_ORIGINS` allowlist, including the actual host and port. Restart Vite after changing its environment variables.

Run the live HTTP check against the local API:

```sh
npm run check:api -- http://127.0.0.1:8010
```

The check expects both `http://localhost:5173` and `http://127.0.0.1:5173` in the local API’s `CORS_ORIGINS`. It creates a fictional local account, creates and cancels a reservation, and verifies authentication, permissions, availability, recommendations and CORS. Credentials remain in process memory. It refuses remote hosts to avoid test writes to a deployed service. It tests the API directly; it does not imply frontend/backend integration. See [the local review](docs/LOCAL_REVIEW.md) for findings.

## Backend

Student 2’s FastAPI/PostgreSQL implementation, database migrations, tests, Docker Compose, CI and deployment configuration are preserved in this repository.

Follow [backend setup and testing](docs/BACKEND.md) for secrets, database startup, migrations, catalog seeding and administrator creation. No real secret or administrator password is included. Backend services are started separately; `npm run dev` starts only the frontend.

- [Backend API handoff](docs/frontend.md)
- [Backend architecture and pricing rules](docs/architecture.md)
- [Backend demonstration scenario](docs/demo.md)

The backend deployment blueprint describes paid resources. Synchronizing this repository does not create or deploy those resources.

## Integration status

The async services in `src/services` use a shared API client. It reads `VITE_API_BASE_URL` first, then `VITE_API_URL`, and defaults to `http://localhost:8000/api/v1` to match Compose. Include `/api/v1` in any override. Keep secrets out of `VITE_` variables because they are included in the browser bundle.

Registration and sign-in use the FastAPI auth endpoints. The browser keeps the bearer token in memory and restores sign-in after reload through an HttpOnly cookie. The session expires one hour after login. Serve the frontend and API on the same site, using localhost for both during development. Booking records and fleet changes are stored by the backend. Real payments are outside project scope.

For current endpoints and payloads, use the [backend API handoff](docs/frontend.md) and the running API's `/docs` or `/openapi.json`. The [original API proposal](docs/API_CONTRACT.md) captures the initial design.

## Repository structure

```text
src/                 Frontend pages, components, state, services and tests
public/              Locally stored frontend images and favicon
e2e/                 Playwright frontend tests
backend/             Student 2’s API, migrations, Python tests and lockfile
.github/workflows/   Backend continuous integration
compose.yaml         Backend development and test services
render.yaml          Backend deployment blueprint
.env.example         Combined public frontend settings and backend placeholders
docs/                Setup, architecture, API handoff, design and verification
```

## Documentation

- [Frontend guide](docs/FRONTEND_GUIDE.md)
- [Backend guide](docs/BACKEND.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Image sources and licenses](docs/ASSETS.md)
- [Future coding-agent instructions](AGENTS.md)

Use `git pull --ff-only` to receive changes from the configured upstream. Commit intentional changes before pushing; do not force-push over another student’s work.
