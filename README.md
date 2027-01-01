# RentLoop

**Own Less. Experience More.**

RentLoop is a peer-to-peer rental marketplace. The monorepo includes a responsive React marketplace and an Express/Mongoose API.

## Requirements

- Node.js 20.19 or later
- MongoDB running as a replica set (required for transactional booking state changes)

## Setup

1. Copy `server/.env.example` to `server/.env`. For local development, set `MONGODB_URI=mongodb://127.0.0.1:27017/rentloop_dev`; keep `MONGODB_TEST_URI` set to the isolated local `rentloop_test` replica set on port `27018`. Configure a 32+ character `JWT_SECRET` and `CLIENT_URL=http://localhost:5173`. The Atlas URI in the example is a placeholder; never use it unchanged.
2. Copy `client/.env.example` to `client/.env`.
3. Install dependencies with `npm ci`, `npm ci --prefix server`, and `npm ci --prefix client`.
4. Start the dedicated test replica set with `npm run mongo:test`. In a second PowerShell window, initialize it once with `mongosh "mongodb://127.0.0.1:27018/admin" --eval "rs.initiate()"`. Keep the first window open while using the database.
5. To load local test accounts and scenario data, run `npm run seed` with `MONGODB_TEST_URI` configured. The seed connects only to that URI and refuses non-loopback MongoDB hosts or any database other than `rentloop_test`; it does not delete unrelated data.
6. Start both apps with `npm run dev`. The React app is at `http://localhost:5173`; the API is at `http://localhost:5000`.

`npm test` runs backend unit tests. `npm run test:integration` runs database-backed API tests when `MONGODB_TEST_URI` is configured. `npm run test:e2e` seeds the isolated test database and runs Playwright in Microsoft Edge; it starts its own API/frontend on ports 5010/5174. MongoDB must be a replica set for transactional booking and dispute operations.

Local seed credentials (never use outside local development):

- Renter: `renter@rentloop.test`
- Owner: `owner@rentloop.test`
- Admin: `admin@rentloop.test`
- Password for all three: `RentLoopLocal!2026` (override with `RENTLOOP_SEED_PASSWORD`)

The frontend uses React, Vite, Tailwind CSS, React Router, Axios, and Lucide icons. Its dark design system uses `#090B0A` backgrounds, `#111512` secondary surfaces, `#171C18` cards, `#B7FF3C` lime accents, `#F5F7F2` primary text, and `#929A91` muted text.

See [API documentation](docs/api.md), [backend environment example](server/.env.example), and [frontend environment example](client/.env.example).

## Production deployment preparation

Deployment configuration is checked in but does not deploy automatically:

- **Vercel:** import the repository with the repository root as the project root. `vercel.json` installs the client lockfile, runs `npm run build`, publishes `client/dist`, and provides SPA route fallback. Set `VITE_API_URL` in the Vercel Production environment to `https://<your-api-domain>/api`, then rebuild. Do not put server or Cloudinary secrets in Vercel variables.
- **Render:** review `render.yaml` before creating the service. Auto-deploy is disabled. The starter web service installs only `server/`, starts the API, and uses `/api/health` for health checks. Render provides `PORT`; the API listens on it.
- **MongoDB Atlas:** create a production cluster and least-privilege database user. In Atlas, open the `rentloop` cluster, choose **Connect → Drivers**, select Node.js, and copy its connection string. Replace the username/password placeholders with the database user's credentials and use `rentloop` as the database name. URL-encode reserved characters in the password. In Render, open the `rentloop-api` web service, go to **Environment**, add `MONGODB_URI` with the complete `mongodb+srv://...` string, and save it as a secret environment variable. The checked-in Render Blueprint marks it `sync: false`, so the value belongs in the Render dashboard, not this repository. Restrict Atlas Network Access to the Render service's outbound IPs where available; do not use unrestricted access as a permanent configuration. The SRV connection string lets the MongoDB driver discover Atlas replica-set members; do not add `directConnection=true`. Booking and dispute transactions require a replica set. Do not set `MONGODB_TEST_URI` on the production service.
- **Cloudinary:** set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Render only. Uploads return `503` until all three are configured.
- **Location lookup:** the backend proxies OpenStreetMap Nominatim reverse geocoding, caches results, and throttles requests to one per second per process. Set `NOMINATIM_CONTACT_EMAIL` to a monitored contact address before production use. No frontend API key is needed; show OpenStreetMap attribution and do not add autocomplete or bulk geocoding to the public Nominatim service.
- **Cookie domain:** the production cookie is `Secure`, `HttpOnly`, and `SameSite=None` so credentialed requests can work with the default Vercel and Render hostnames. The production API also rejects unsafe browser requests whose `Origin`/`Referer` does not match `CLIENT_URL`. Browser third-party-cookie restrictions may still block this cross-site setup; custom frontend and API domains under the same registrable domain (for example, `rentloop.example` and `api.rentloop.example`) are more reliable. Do not set a broad `COOKIE_DOMAIN` unless sharing the cookie with additional trusted subdomains is required.

Set these Render environment variables in the dashboard; values marked secret must never be committed:

| Variable | Required | Notes |
| --- | --- | --- |
| `NODE_ENV` | Yes | `production` (set by `render.yaml`). |
| `MONGODB_URI` | Yes, secret | Atlas replica-set URI with credentials stored only in Render. |
| `JWT_SECRET` | Yes, secret | Render generates a value through the Blueprint; keep it at least 32 characters. |
| `CLIENT_URL` | Yes | Exact production frontend origin, without a trailing slash. |
| `CLOUDINARY_CLOUD_NAME` | Yes for image upload | Cloudinary account value. |
| `CLOUDINARY_API_KEY` | Yes for image upload | Cloudinary credential; keep on Render only. |
| `CLOUDINARY_API_SECRET` | Yes for image upload, secret | Keep on Render only. |
| `NOMINATIM_CONTACT_EMAIL` | Recommended for location lookup | Monitored contact address used to identify the application to Nominatim. |
| `PLATFORM_FEE_RATE` | Optional | Defaults to `0.1`; keep aligned with the frontend build-time `VITE_PLATFORM_FEE_RATE`. |
| `PORT` | Render-managed | Do not hardcode; Render injects it. |

Before launch, verify the custom-domain cookie flow from the deployed Vercel origin, Atlas transaction support and indexes, real Cloudinary uploads, and provider health checks. The current app does not process payments; booking totals and payment statuses are not a payment integration. See [production readiness report](docs/PRODUCTION_READINESS.md) for tested scope and remaining launch blockers.
