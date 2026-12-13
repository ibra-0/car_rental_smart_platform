# DriveRent frontend agent instructions

## Project scope and ownership

DriveRent is a university car-rental project for Almaty. Student 1, Razyyev Ibrakhim (24B030181), owns the React frontend, UI/UX, responsive layouts, client interactions, frontend tests, and integration preparation. Use strict TypeScript, Vite, the existing component system, English and Russian localization, and KZT for displayed prices.

Student 2 owns the FastAPI backend, database and migrations, real authentication and authorization, booking API and business rules, and the recommendation algorithm. Treat `backend/`, `.github/`, `compose.yaml`, `render.yaml`, and backend CI/deployment configuration as Student 2's work. Preserve them. Do not change backend behavior, schemas, migrations, CI, or deployment as part of frontend work unless the user explicitly asks for that work. Do not add a payment provider, expose secrets, or present demo authentication as real security.

## Frontend architecture

- Keep shared domain contracts in `src/types`, date and other frontend-only rules in `src/utils`, API operations in `src/services`, language dictionaries in `src/i18n`, route-level screens in `src/pages`, and reusable UI in `src/components`. These directories exist in the current repository. There is no current `src/data` directory; do not document or assume one without adding it intentionally.
- Pages and components should use the existing service and context boundaries. Keep API DTO conversion in `src/services/mappers.ts`; keep request construction in the relevant service. Do not duplicate API mappings or business rules in page markup.
- Frontend services are asynchronous and use the shared API client. Add loading, empty, and error feedback appropriate to each affected flow. Check the backend handoff/OpenAPI contract before changing a request or DTO, and keep the frontend adapter consistent with it. Do not silently substitute mock data for a failed live request.
- The backend is authoritative for availability, booking overlap, prices, booking state transitions, roles, and recommendation scoring. Frontend validation improves usability but is not a security or consistency boundary. Keep rental date validation in `src/utils` and submit valid dates through the service layer; never implement the actual recommendation algorithm in the frontend.
- Preserve account boundaries and the current in-memory access-token handling. Never write passwords, access tokens, names, emails, phone numbers, or identity documents to localStorage, logs, fixtures, or committed files. Use fictional values in tests. If a clearly identified demo-only persistence mode is added, persist only non-sensitive demo booking metadata and UI/fleet state, and document that it is not secure or authoritative.
- Prefer reusable components and bounded page modules. Avoid duplicated rules and `any`; preserve strict TypeScript checks.
- Keep English and Russian dictionaries aligned when changing user-facing text. Use the existing language provider and translation keys rather than hard-coded text that bypasses localization.

## Design and accessibility

Follow `docs/DESIGN_SYSTEM.md` and record new image sources and licenses in `docs/ASSETS.md` (and the project's photo-credit page when required by its existing asset process). Use the documented neutral surfaces, charcoal text, and orange action colors. Use locally stored, licensed photography. Vehicle photos are reference imagery: do not claim they show the exact trim, year, or rental vehicle. Do not add fabricated testimonials or statistics, decorative gradients, excessive motion, or emoji icons. Keep demo disclosures clear where they affect a decision.

Use semantic forms with visible labels, keyboard-operable controls, visible focus, and accessible Radix dialogs where appropriate. Respect reduced-motion preferences. Keep mobile navigation usable and tables scrollable within their own containers. For layout or visual changes, inspect the affected screens at 375, 390, 768, 1024, 1440, and 1920 CSS pixels; check for clipped content, page-level horizontal overflow, broken images, and inaccessible controls. These are review widths, not a claim that every route has an automated test at every width.

## Verification

Run checks from the repository root. Node.js 26 and npm 11 are declared by `package.json`; use `npm ci` to install the lockfile when dependencies need installing.

- After a meaningful frontend code change, run `npm run lint`, `npm run typecheck`, `npm run test`, and `npm run build`.
- Add or update focused tests when changing frontend-owned rules; do not add tests that only mirror static markup.
- When a change affects a customer or admin flow, route protection, or responsive behavior, also run `npm run test:e2e`. Playwright is configured to use an installed Google Chrome (`channel: "chrome"`). If Chrome is unavailable, report that limitation; do not claim E2E passed.
- For visual/layout changes, inspect real browser screenshots at the widths listed above in addition to applicable automated tests. Report which screens and widths were inspected.
- `npm run check:api -- <loopback-origin>` is the repository's live API smoke check, not a frontend test. Run it only when live API verification is relevant and the local API is available; it creates fictional local test data. Do not target a deployed or other remote service.
- Documentation-only edits do not require frontend test runs. Report the checks actually run and their results; never infer success from an earlier report.

Do not run formatters that rewrite unrelated files. Preserve existing user changes. Do not invent Git author details, force-push, or push without explicit user authorization.
