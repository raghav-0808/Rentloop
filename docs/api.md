# RentLoop API

Base URL: `http://localhost:5000/api`. `GET /` returns API discovery information. JSON responses use `{ "success": boolean, "data"?: object, "message"?: string }`. Lists include `data.items` and `data.pagination` (`page`, `limit`, `total`, `pages`). Errors have `success: false` and a `message`; validation errors additionally include `errors`.

Authentication uses the HTTP-only `rentloop_token` cookie. Send requests with credentials enabled. Production uses `SameSite=None; Secure` for split frontend/API origins; browsers that block third-party cookies may require same-site custom domains. The server only accepts the configured `CLIENT_URL`.

## Endpoints

| Method | Path | Access |
| --- | --- | --- |
| GET | `/health` | Public |
| GET | `/locations/reverse?latitude=<lat>&longitude=<lon>` | Public; rate limited |
| POST | `/auth/register`, `/auth/login` | Public; rate limited |
| POST | `/auth/logout` | Public |
| GET | `/auth/me` | Signed in |
| PATCH | `/auth/profile`, `/auth/password`, `/auth/account-status` | Signed in |
| GET | `/products`, `/products/:id` | Public; available listings |
| POST | `/products` | Signed in; publishes the listing immediately |
| PATCH/DELETE | `/products/:id` | Listing owner |
| PATCH | `/products/:id/availability` | Listing owner |
| GET | `/products/my-listings` | Signed in |
| GET | `/products/my-listings/:id` | Listing owner |
| POST | `/bookings` | Signed in |
| GET | `/bookings/my-rentals`, `/bookings/my-requests`, `/bookings/:id` | Participant |
| PATCH | `/bookings/:id/status` | Booking participant |
| PATCH | `/bookings/:id/return-status` | Renter requests return; owner confirms it |
| POST | `/reviews` | Signed in; completed booking participant |
| GET | `/reviews/product/:productId` | Public |
| GET/POST/DELETE | `/favourites`, `/favourites/:productId` | Signed in |
| POST | `/disputes` | Booking participant |
| GET | `/disputes/my-disputes`, `/disputes/:id` | Participant |
| GET | `/notifications` | Signed in |
| GET | `/notifications/unread-count` | Signed in |
| PATCH | `/notifications/:id/read`, `/notifications/read-all` | Recipient |
| POST | `/uploads/images` | Signed in; Cloudinary configured; 1–4 JPEG/PNG/WebP images, up to 5 MB each |
| DELETE | `/uploads/images` | Signed in; removes only the caller's uploaded Cloudinary assets |
| GET | `/admin/dashboard`, `/admin/users`, `/admin/products`, `/admin/bookings`, `/admin/disputes` | Admin |
| PATCH | `/admin/users/:id/status`, `/admin/products/:id/status`, `/admin/disputes/:id` | Admin |

Changing dispute status or resolution notifies both booking participants.

Pagination is available with `?page=1&limit=20`; the maximum limit is 100. Product listing filters include `city`, `category`, `condition`, `minPrice`, `maxPrice`, and `search`. Product sorting accepts `sort=newest`, `sort=price_asc`, `sort=price_desc`, or `sort=popular` (ordered by review count, then recency).

## Locations

Call `GET /locations/reverse?latitude=12.9716&longitude=77.5946` after an explicit user location action. It validates WGS84 latitude/longitude ranges and returns `data.location` with `city`, `state`, `country`, `latitude`, and `longitude`. Reverse lookup uses OpenStreetMap Nominatim; the API caches nearby coordinates for 24 hours, coalesces concurrent requests, and serializes provider requests to at most one per second per server process. Configure `NOMINATIM_CONTACT_EMAIL` with a monitored contact address for the identifying User-Agent and Nominatim email parameter. No API key is used.

Listing create/update accepts optional `state`, `country`, `latitude`, and `longitude` alongside the existing required `city`. Coordinates must be supplied together and within range. Existing listings without coordinates remain valid and searchable. Coordinates are excluded from public product list/detail responses and can only be read through the authenticated owner's listing-detail endpoint.

## Booking rules

Send `POST /bookings` with `{ "product": "<id>", "startDate": "YYYY-MM-DD", "endDate": "YYYY-MM-DD" }`. Dates represent UTC calendar days; the end date is exclusive. The server derives days, daily-price rental amount, security deposit, and platform fee. The fee rate is configured by `PLATFORM_FEE_RATE` (default 10%). Booking create and confirmation use MongoDB transactions and a product write to serialize competing reservations; use a replica set.

Booking status transitions are `pending` to `confirmed` or `rejected` by the owner, and `pending` to `cancelled` by the renter; `confirmed` can become `active` by the owner on or after the start date or `cancelled` by the renter. For an active booking, the renter requests a return with `PATCH /bookings/:id/return-status` and `{ "returnStatus": "return_requested" }`; the owner confirms it with `{ "returnStatus": "returned" }`, which completes the booking. The server only permits the appropriate participant and state transition. Only confirmed and active bookings block overlapping date ranges.

## Account and demo notes

Registration never accepts a role. New listings are visible immediately; owners and admins can pause or restore availability. Admin access must be granted out of band in a real deployment. The local seed accounts are documented in the README; the seed script only accepts a loopback MongoDB URI for `rentloop_test` and refuses to run when `NODE_ENV=production`.
