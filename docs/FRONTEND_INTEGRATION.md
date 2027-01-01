# RentLoop Frontend / Backend Integration

## Scope and client configuration

The React client uses the shared Axios instance in `client/src/services/api.js`. It reads `VITE_API_URL` (default: `http://localhost:5000/api`) and sends cookies with `withCredentials: true`. The API accepts the configured `CLIENT_URL` with credentialed CORS. Authentication state is restored from `GET /auth/me`; passwords are not stored in browser storage.

## Endpoint mapping and integration status

All paths below are relative to `/api`.

| Frontend action | Endpoint(s) | Status and evidence |
| --- | --- | --- |
| Restore session, register, log in, log out | `GET /auth/me`, `POST /auth/register`, `POST /auth/login`, `POST /auth/logout` | Registration, current-user response, and logout/session-clearing were exercised in the browser. Login is wired but was not separately verified. |
| Edit profile and change password | `PATCH /auth/profile`, `PATCH /auth/password` | Profile form save and reload/read-back passed after the rate-limit fix. Password change was not tested. |
| Search and browse listings | `GET /products` | Browser search with city/category filters returned a matching API product. Search and listing cards use API data rather than substitute product fixtures. |
| View product and reviews | `GET /products/:id`, `GET /reviews/product/:productId` | Wired in `ProductPage.jsx`; product-page review loading and review submission were not independently exercised end to end. |
| Create, edit, and delete a listing | `GET /products/my-listings`, `GET /products/my-listings/:id`, `POST /products`, `PATCH /products/:id`, `DELETE /products/:id` | Browser checks created, edited, and deleted a temporary listing. The temporary listing was removed. |
| Upload listing images | `POST /uploads/images` | Wired with multipart form data. Not verified with Cloudinary: credentials are absent in the local configuration, and the server returns `503` when they are missing. HTTPS image URLs remain available. |
| Request and manage rentals/returns | `POST /bookings`, `GET /bookings/my-rentals`, `GET /bookings/my-requests`, `GET /bookings/:id`, `PATCH /bookings/:id/status`, `PATCH /bookings/:id/return-status` | Date selection/estimate and participant/date validations are exercised. Complete transactional booking and return changes require a replica set; the available local MongoDB is standalone. |
| Add/remove and view favourites | `GET /favourites`, `POST /favourites/:productId`, `DELETE /favourites/:productId` | Add, remove, empty state, and available-product display were checked in the browser. |
| Submit or view reviews | `POST /reviews`, `GET /reviews/product/:productId` | API integration tests submit an eligible review, reject duplicates/invalid ratings, and verify returned averages. Product-page browser verification remains outstanding. |
| Create and view disputes | `POST /disputes`, `GET /disputes/my-disputes`, `GET /disputes/:id` | Participant detail and admin resolution APIs are integration-tested. Dispute creation requires a transaction-capable MongoDB replica set and remains unverified locally. |
| View/mark notifications | `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` | Read/unread counts, individual read, mark-all, and recipient isolation are covered by database-backed API integration tests. No Socket.IO client/live-update integration is present; the UI does not claim live updates. |
| Admin dashboard and moderation | `GET /admin/dashboard`, `GET /admin/users`, `GET /admin/products`, `GET /admin/bookings`, `GET /admin/disputes`, `PATCH /admin/users/:id/status`, `PATCH /admin/products/:id/status`, `PATCH /admin/disputes/:id` | Admin statistics, listings, user/product moderation, and dispute resolution are covered by API integration tests. Non-admin denial is covered. The admin UI has status/response/resolution controls. |

The API also exposes `PATCH /auth/account-status`, which is not currently exposed by the frontend.

## Verification performed

### Browser and local API checks

- `GET http://localhost:5000/api/health`: HTTP 200.
- Registration, current-user lookup, and logout/session clearing: passed. The temporary registration account was deleted after testing.
- Profile form save and persisted read-back after a page reload: passed. The temporary verification account was deleted.
- Product search with city/category filters: returned an API-backed result.
- Listing create/edit/delete: passed; the temporary listing was deleted.
- Favourite add/remove from product cards and product details, plus resulting empty/available states: passed.
- Notifications empty state: passed.
- Non-admin access to `/admin`: denied/redirected.
- Booking date selection and client-side price estimate: checked; database API tests cover past/reversed dates, participant access, and rejection of direct completion.
- An initial profile request received HTTP 429 during repeated browser checks. After narrowing the credential throttle, the profile form update and reload/read-back succeeded.
- API integration tests cover review eligibility/duplicates/averages, admin authorization and moderation, dispute resolution, notification recipient/read behavior, booking list access/date validation, and upload validation/missing-provider behavior.
- Complete booking writes and dispute creation were skipped because the local MongoDB server reports standalone mode; those workflows require a replica set.

The `429` exposed that the 30-per-15-minute credential throttle also covered session restoration and profile routes. It is now scoped to registration and login, while the general API limiter remains in place. Both an automated regression test and a live local API check sent 31 unauthenticated `GET /auth/me` requests and confirmed each returned the expected `401`, rather than the credential throttle rejecting session checks.

### Automated checks

| Command | Result |
| --- | --- |
| `npm test` | Passed: 42 tests, 0 failures; 1 database integration test skipped because `MONGODB_TEST_URI` was unset. |
| `npm run test:integration` with `MONGODB_TEST_URI=mongodb://127.0.0.1:27017/rentloop_test` | Passed: 6 checks, 0 failures; transaction workflow skipped because local MongoDB is standalone. |
| `npm run build` | Passed: Vite production build completed. |
| `git diff --check` | Passed. |

## Remaining integration gaps

- Password changes have not been tested.
- Booking creation, approval/rejection, hand-off/return transitions, and dispute creation need a MongoDB replica set; the transaction-gated integration test is present but skipped locally.
- Image-file upload needs Cloudinary credentials; with the current local setup it is unavailable by design.
- The admin API is integration-tested with a generated temporary admin fixture. Browser automation of the admin interface remains unverified.
- Notifications are request/refresh based; Socket.IO is not connected to the frontend.
- No payment-provider workflow is implemented; booking payment status is not proof of a real payment.

## Environment configuration

- `server/.env`: `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), and `CLIENT_URL` are required. `PORT`, `NODE_ENV`, `JWT_EXPIRES_IN`, `COOKIE_DOMAIN`, and `PLATFORM_FEE_RATE` are optional.
- Cloudinary file upload additionally needs `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
- `client/.env`: set `VITE_API_URL` to the API base URL, for example `http://localhost:5000/api`. Set `VITE_PLATFORM_FEE_RATE` to the same value as server `PLATFORM_FEE_RATE` to keep the booking estimate aligned; the server remains authoritative for the actual amount.
- SMTP variables are present in the server example for future email support; email notifications are not part of this integration.

See `api.md` for request shapes, pagination, booking rules, and the complete backend endpoint list.
