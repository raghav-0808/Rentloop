# RentLoop Pre-Frontend Readiness

**Checked:** 2026-12-31  
**Readiness:** **PARTIAL** — authentication, product discovery, listings, and the reviewed supporting APIs are usable. Full booking and dispute submission are blocked until MongoDB runs as a replica set.

## Readiness checklist

| # | Area | Status | Findings |
| --- | --- | --- | --- |
| 1 | Project structure | **PARTIAL** | Root `client/`, `server/`, and `docs/` exist. Server architecture folders and modules are populated. Several client folders (`assets`, `hooks`, `utils`, and components for bookings, dashboard, forms, and layout) are empty placeholders and therefore are not represented in Git. |
| 2 | Express startup | **COMPLETE** | Started a fresh server process on port 5517 against local MongoDB; `/api/health` returned HTTP 200. |
| 3 | MongoDB configuration | **BLOCKED** | Mongoose connects, but the available local MongoDB is standalone. The example URI requests `replicaSet=rs0`; booking and dispute writes use transactions and require a configured replica set. Use MongoDB Atlas or configure the local instance as a replica set before enabling those flows. |
| 4 | Mongoose models | **COMPLETE** | User, Product, Booking, Review, Dispute, Favourite, and Notification schemas include references, validation, timestamps, and relevant indexes/uniqueness constraints. |
| 5 | Authentication APIs | **COMPLETE** | Registration, login, logout, current-user, profile, password, and account-status routes exist. Cookie-based auth and password-hash exclusion were exercised in prior API smoke checks; this check also exercised registration and admin login. |
| 6 | Product APIs | **COMPLETE** | Browse/filter/detail and owner listing routes exist. Disposable-database smoke checks passed for listing creation, owner listings, public browse, and detail. |
| 7 | Booking APIs and overlap prevention | **BLOCKED** | Route handlers and date/overlap logic exist. The overlap query uses half-open date ranges and checks confirmed/active bookings; product writes serialize concurrent confirmations. End-to-end booking behavior cannot run on the current standalone MongoDB because transactions are unavailable. |
| 8 | Reviews, favourites, disputes, notifications | **PARTIAL** | Review create/read, favourite add/list/remove, notification list/read, and dispute list/detail were exercised successfully. Dispute participant detail access was fixed and regression-tested. Booking/dispute creation uses transactions; notifications are emitted for booking events only. |
| 9 | Admin APIs and role authorization | **PARTIAL** | Admin dashboard and list APIs for users/products/bookings/disputes returned HTTP 200; a non-admin received HTTP 403. User/product status routes exist. There is no role-promotion API or admin dispute-resolution API. |
| 10 | Imports, exports, dependencies | **COMPLETE** | Fresh server startup loaded the backend modules; backend tests and the Vite build passed. `npm ls --depth=0` for root/server/client reported installed dependency trees without missing or invalid packages. |
| 11 | Environment examples and `.gitignore` | **COMPLETE** | Both `.env.example` files exist. `.gitignore` excludes real `.env` files, dependencies, build output, and logs; tracked files include examples, not actual environment files. |
| 12 | Cloudinary | **PARTIAL** | SDK integration is conditional and upload restrictions are present. No Cloudinary credentials are configured in this environment; the upload endpoint correctly returned HTTP 503. |
| 13 | Backend tests | **COMPLETE** | `npm test`: 12 tests passed, 0 failed. |
| 14 | Frontend build | **COMPLETE** | `npm run build`: Vite production build succeeded. |
| 15 | Root npm scripts | **COMPLETE** | Root scripts exist for combined development, server/client development, server start, client build, backend tests, and seeding. |
| 16 | Git history/status | **COMPLETE** | Verified all 7 existing commits remain in history. The worktree was clean before this readiness report and fix; no commit or push was made during this check. |
| 17 | Remaining functionality | **PARTIAL** | No payment processing/refunds, complete return-inspection workflow, dispute-resolution API, email verification/notifications, or owner-role promotion workflow. These are product gaps, not missing modules needed for auth/catalog integration. |

## API surface available to the client

Base URL: `http://localhost:5000/api` (override with `VITE_API_URL`). Authenticated browser requests must send credentials/cookies.

- **Health:** `GET /health`
- **Authentication:** `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/profile`, `PATCH /auth/password`, `PATCH /auth/account-status`
- **Products/listings:** `GET /products`, `GET /products/:id`, `POST /products`, `PATCH /products/:id`, `DELETE /products/:id`, `GET /products/my-listings`, `GET /products/my-listings/:id`
- **Bookings:** `POST /bookings`, `GET /bookings/my-rentals`, `GET /bookings/my-requests`, `GET /bookings/:id`, `PATCH /bookings/:id/status` — transaction-capable MongoDB required
- **Reviews:** `POST /reviews`, `GET /reviews/product/:productId`
- **Favourites:** `GET /favourites`, `POST /favourites/:productId`, `DELETE /favourites/:productId`
- **Disputes:** `POST /disputes`, `GET /disputes/my-disputes`, `GET /disputes/:id` — dispute creation requires transaction-capable MongoDB
- **Notifications:** `GET /notifications`, `PATCH /notifications/:id/read`
- **Uploads:** `POST /uploads/images` — requires Cloudinary configuration
- **Admin:** `GET /admin/dashboard`, `GET /admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/products`, `PATCH /admin/products/:id/status`, `GET /admin/bookings`, `GET /admin/disputes` — admin role required

All list endpoints support pagination where implemented. See [API documentation](./api.md) for request/response and booking details.

## Environment variables to configure

**Server (`server/.env`):**

- Required: `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), `CLIENT_URL`
- Common optional settings: `PORT` (default `5000`), `NODE_ENV`, `JWT_EXPIRES_IN` (default `7d`), `COOKIE_DOMAIN`, `PLATFORM_FEE_RATE` (default `0.1`)
- Image uploads: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Future email workflows: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` (not currently used)

Use a replica-set/Atlas MongoDB URI for transaction-dependent workflows. The checked-in example specifies local `replicaSet=rs0`; a standalone local MongoDB is not sufficient.

**Client (`client/.env`):**

- `VITE_API_URL=http://localhost:5000/api` (the client has this default if unset)

Do not commit real `.env` files or secrets.

## Integration decision

The backend is ready to integrate for authentication, catalog/listings, reviews, favourites, notification reads, and admin reads. It is **not fully ready for booking/dispute-write integration against the current local database**. Before relying on the product page's booking request, configure a replica set and test booking creation, confirmation, overlap conflicts, and dispute creation against it. Cloudinary is only required if the client will upload files; current listing forms can submit HTTPS image URLs.

No frontend design or implementation was performed. Existing commits were preserved; this readiness report and the dispute-access fix are uncommitted pending review.
