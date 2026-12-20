# DriveRent frontend guide

DriveRent is a university car-rental project for Almaty. The React frontend provides English and Russian interfaces and displays prices in KZT. The catalog, accounts, bookings, pickup locations, reviews, notifications and recommendations use the FastAPI API.

## Run locally

Use Node.js 26 and npm 11 or newer. Run the following commands from the repository root. For a first-time API setup, follow the [backend guide](BACKEND.md) to configure the ignored root `.env`, build the API image, apply migrations and seed an empty catalog.

Set the frontend API URL in the root `.env`. It must match the exposed API port and include `/api/v1`. For the default Compose port, use:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

For the port 8010 setup shown in the [README](../README.md#local-review-setup), use `http://localhost:8010/api/v1` instead. The client reads `VITE_API_BASE_URL` first, then `VITE_API_URL`, and defaults to `http://localhost:8000/api/v1` if both are unset. Keep secrets out of `VITE_` variables because Vite exposes them to browser code.

On an initialized local stack:

```sh
docker compose up -d --wait db api
npm ci
npm run dev -- --host localhost
```

Open the local URL printed by Vite, normally `http://localhost:5173`. The API's `CORS_ORIGINS` must include the exact frontend origin you open. For CORS, `http://127.0.0.1:5173` and `http://localhost:5173` are distinct origins. Restart Vite after changing the frontend environment. Open `/docs` on the API origin for Swagger or `/openapi.json` for the schema.

## Features and routes

| Route | Access | Behavior |
| --- | --- | --- |
| `/` | Public | Featured vehicles and rental search by dates, pickup location and class |
| `/cars` | Public | Browse active vehicles with search, filters, sorting and availability by rental period |
| `/cars/:id` | Public | Vehicle details, reference photos, rental quotes and reviews. Posting a review requires sign-in. |
| `/search` | Public | Search vehicles, pickup locations and reviews. Signed-in users can also see bookings they have permission to view. |
| `/recommendations` | Public | Describe a trip in English or Russian. Gemini extracts dates, pickup point and optional daily budget, and suggests a class. The API ranks available cars. |
| `/login`, `/register` | Public | Sign in with an existing account or register a customer account |
| `/booking/:carId` | Signed in | Select rental dates and a pickup location, review the quote and submit a booking |
| `/dashboard` | Signed in | View and cancel eligible reservations, edit the profile and read notifications |
| `/admin` | Administrator | View statistics and manage vehicles, booking statuses, user roles and pickup locations |

The catalog comes from the API, so its contents depend on the database in use. Vehicle photos are reference imagery. See the [asset register](ASSETS.md) and [photo credits](../public/photo-credits.html) for sources and licenses.

## Architecture and data handling

- `src/services/api.ts` provides the shared HTTP client. The services build requests and use `src/services/mappers.ts` to convert API payloads into the frontend types in `src/types`.
- `src/context/AppContext.tsx` coordinates the signed-in user, pickup locations and notification count. Login gets a bearer token from the API and loads the user profile. On reload, the app checks `GET /auth/session` and loads the current profile before evaluating route permissions. Login and session requests include credentials. A scoped HttpOnly cookie restores sign-in until the original one-hour expiry. Use the same site for the UI and API, such as `localhost` on both ports.
- Logout clears the cookie via `DELETE /auth/session`. HTTP 401 clears the in-memory token. Login and logout notify other open tabs to reload without sending account data. Use a separate browser profile or private window to demonstrate different accounts simultaneously.
- Bookings, accounts and fleet records are stored by the backend. The UI keeps the language preference in `localStorage` and does not put credentials, tokens or booking records there. Protected routes guide navigation, and the backend enforces account and administrator permissions.
- `src/pages` contains route-level screens, `src/components` holds shared UI, and `src/i18n` contains the English and Russian dictionaries. `src/utils` holds frontend validation and formatting helpers.

## Rental dates and pricing

The frontend sends rental times with Almaty's `+05:00` offset and formats booking timestamps in `Asia/Almaty`. It checks date order and past pickups before submitting a request. The API decides availability, calculates quotes and rechecks both when a customer books. Display the server's saved booking total in whole KZT. A quote does not reserve a vehicle or lock the price. The API enforces cancellation and status changes. There is no payment flow.

Refer to the [backend API handoff](frontend.md) and running OpenAPI schema for current endpoints and payloads. The [original proposal](API_CONTRACT.md) records the initial design.

## Verification

```sh
npm run lint
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

Vitest covers frontend utilities and localization. Playwright uses installed Google Chrome and intercepts API requests with fixtures for its journey and layout tests. To check the running API directly, use `npm run check:api -- http://127.0.0.1:8000` with the local API port. The check requires both frontend origins listed above in `CORS_ORIGINS`. That command creates a fictional account and creates and cancels a booking in the selected local database. To verify the browser integration, open `/cars` and confirm that vehicles from the running API render.

## Ownership

Student 1, Razyyev Ibrakhim, owns the frontend, UI, localization and browser tests. Student 2 owns the API, database, authentication, booking rules and recommendation algorithm. See [AGENTS.md](../AGENTS.md) for workspace guidance.
