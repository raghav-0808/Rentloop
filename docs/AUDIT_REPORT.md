# RentLoop Project Audit

**Audit scope:** existing client, server, API documentation, dependency manifests, environment examples, and tracked files. The audit did not recreate the project or expand the frontend.

## Summary

The project has a working React/Vite client and a modular Express/Mongoose API. Documented REST endpoints are present, and the backend tests and production client build pass. The audit found and fixed defects affecting booking activation, upload error responses, cookie expiration, demo seeding safety, unavailable listings, and participant access to dispute details.

## Completed features

- Monorepo separates the React/Vite client and Express API, with controllers, routes, models, services, validators, middleware, and configuration in separate modules.
- Mongoose models exist for users, products, bookings, reviews, disputes, favourites, and notifications, with references, schema validation, timestamps, and relevant indexes.
- Authentication includes registration, login, logout, current-user lookup, profile updates, password changes, and account activation status. Passwords use bcrypt; JWTs are delivered in HTTP-only cookies.
- Authorization middleware protects authenticated routes and admin routes. Product and booking operations verify ownership/participation in their controllers or services.
- Product search/listing, owner listing management, bookings, reviews, favourites, disputes, notifications, image uploads, and admin read/status endpoints are implemented.
- Booking amounts are recalculated on the server. UTC date ranges are validated, the end date is exclusive, and booking creation/confirmation use transactions plus a product write to serialize competing confirmations.
- Security controls include Helmet, configured credentialed CORS, API/auth rate limits, request size limits, express-validator validation, password-hash exclusion, and production error-message redaction.
- API documentation and client/server environment examples are present. `.gitignore` excludes environment files, dependencies, logs, and build output; tracked files include examples but no actual `.env` files.

## Missing or incomplete functionality

- Payment processing is not integrated. `paymentStatus` is persisted, but there are no payment-provider, capture, refund, or webhook flows.
- Return handling is limited: completion sets the return status to `returned`, but there are no renter return-request or owner inspection transitions.
- Admins can list disputes but cannot change dispute status, write an admin response, or record a resolution through an API.
- Email verification and email notification workflows are not implemented. Nodemailer configuration/dependency is present but unused.
- Registration always assigns the `renter` role, and there is no role-promotion API. Any authenticated user can create listings, so `owner` is not a separately enforced capability; admin authorization is enforced.
- The client currently focuses on discovery, listing details, authentication, and owner listings; renter booking, payment, and dispute-management screens are not present.
- Cloudinary upload behavior was not exercised against the provider because credentials are not configured in this local audit environment.
- Booking/dispute transaction behavior requires a MongoDB replica set. The available local MongoDB is standalone, so transaction integration and concurrent booking behavior could not be exercised here.

## Bugs found and fixed

1. **Owners could not activate a confirmed booking through the API.** The booking service allowed `confirmed -> active`, but request validation rejected `active`. The validator now accepts the transition.
2. **Upload size-limit errors could become HTTP 500 responses.** Multer errors are now mapped to client errors; file-size violations return 413 and other Multer limits return 400.
3. **Cookie lifetime could disagree with JWT expiration.** The cookie's `Max-Age` is now derived from the signed token's `exp` claim, so custom `JWT_EXPIRES_IN` settings are respected.
4. **Demo seed data could be created in production.** The seed command now refuses to run when `NODE_ENV=production`. The fixed demo credential remains documented for local development only.
5. **Unavailable products could still be fetched by direct ID.** Public detail lookup now requires an approved, available listing, matching the browse endpoint.
6. **Booking participants could be denied access to dispute details.** The access check compared ObjectId `.id` buffers with string IDs; it now compares normalized participant IDs.

## Tests and checks

- `npm test` — passed: 12 tests, 0 failures.
- `npm run build` — passed: Vite production build completed.
- `npm audit --prefix server` — passed: 0 vulnerabilities reported.
- `npm audit --prefix client` — passed: 0 vulnerabilities reported.
- Production seed guard — verified to refuse execution before connecting to the database.
- Disposable-database API smoke tests — passed authentication, product listing, favourites, reviews, notification read, dispute participant reads, admin reads/role denial, and unavailable-product access. Cloudinary correctly returned 503 without credentials.
- `GET http://localhost:5000/api/health` — returned a successful health response during the audit.
- `git diff --check` — passed.

## Remaining limitations and risks

- Transaction-dependent booking and dispute paths still need integration tests on a replica-set MongoDB deployment, including concurrent overlapping requests.
- The seed script contains a known demo password, which is intentionally disclosed for local setup. Do not reuse it or run the seed in shared environments; the production guard is defense in depth.
- Account verification, payment/refund handling, complete return inspections, and dispute resolution should be implemented before treating the marketplace as production-ready.
- Existing tests are primarily unit and HTTP validation/health tests; broader database-backed authorization and workflow coverage is recommended.

## Recommended next steps

1. Configure a local replica set and add transaction/concurrency integration tests for booking creation, confirmation, cancellation, and disputes.
2. Define payment-provider and return-inspection workflows before wiring their existing status fields into the UI.
3. Add admin dispute resolution and user verification/email workflows.
4. Add renter booking and account-management screens after backend workflow decisions are settled.

## Suggested commits

- `fix(api): align booking, session, upload, and listing behavior`
- `fix(seed): prevent demo data from running in production`
- `docs(audit): add audit report and clarify API behavior`
