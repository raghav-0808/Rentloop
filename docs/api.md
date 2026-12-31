# RentLoop API

Base URL: `http://localhost:5000/api`. `GET /` returns API discovery information. JSON responses use `{ "success": boolean, "data"?: object, "message"?: string }`. Lists include `data.items` and `data.pagination` (`page`, `limit`, `total`, `pages`). Errors have `success: false` and a `message`; validation errors additionally include `errors`.

Authentication uses the HTTP-only `rentloop_token` cookie. Send requests with credentials enabled. The server only accepts the configured `CLIENT_URL`.

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| GET | `/health` | Public |
| POST | `/auth/register`, `/auth/login` | Public; rate limited |
| POST | `/auth/logout` | Public |
| GET | `/auth/me` | Signed in |
| PATCH | `/auth/profile`, `/auth/password`, `/auth/account-status` | Signed in |
| GET | `/products`, `/products/:id` | Public; only approved and available listings |
| POST | `/products` | Signed in; listing starts pending admin approval |
| PATCH/DELETE | `/products/:id` | Listing owner |
| GET | `/products/my-listings` | Signed in |
| GET | `/products/my-listings/:id` | Listing owner |
| POST | `/bookings` | Signed in |
| GET | `/bookings/my-rentals`, `/bookings/my-requests`, `/bookings/:id` | Participant |
| PATCH | `/bookings/:id/status` | Booking participant |
| POST | `/reviews` | Signed in; completed booking participant |
| GET | `/reviews/product/:productId` | Public |
| GET/POST/DELETE | `/favourites`, `/favourites/:productId` | Signed in |
| POST | `/disputes` | Booking participant |
| GET | `/disputes/my-disputes`, `/disputes/:id` | Participant |
| GET | `/notifications` | Signed in |
| PATCH | `/notifications/:id/read` | Recipient |
| POST | `/uploads/images` | Signed in; Cloudinary configured; JPEG/PNG/WebP up to 5 MB each, max 8 |
| GET | `/admin/dashboard`, `/admin/users`, `/admin/products`, `/admin/bookings`, `/admin/disputes` | Admin |
| PATCH | `/admin/users/:id/status`, `/admin/products/:id/status` | Admin |

Pagination is available with `?page=1&limit=20`; the maximum limit is 100. Product listing filters include `city`, `category`, `condition`, `minPrice`, `maxPrice`, and `search`. Product sorting accepts `sort=newest`, `sort=price_asc`, `sort=price_desc`, or `sort=popular` (ordered by review count, then recency).

## Booking rules

Send `POST /bookings` with `{ "product": "<id>", "startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD" }`. Dates represent UTC calendar days; the end date is exclusive. The server derives days, daily-price rental amount, security deposit, and platform fee. The fee rate is configured by `PLATFORM_FEE_RATE` (default 10%). Booking create and confirmation use MongoDB transactions and a product write to serialize competing reservations; use a replica set.

Booking status transitions are `pending` to `confirmed` or `rejected` by the owner, and `pending` to `cancelled` by the renter; `confirmed` can become `active` by the owner on or after the start date or `cancelled` by the renter; `active` can become `completed` by the owner. Only confirmed and active bookings block overlapping date ranges.

## Account and demo notes

Registration never accepts a role. New listings require admin approval. Admin access must be granted out of band in the database. The seed demo password is `RentLoopDemo!2026`; do not use it outside local development.
The demo seed command refuses to run when `NODE_ENV=production`.
