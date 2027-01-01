# RentLoop Local Testing Guide

## Safety and prerequisites

- Use Node.js 20.19 or later and a local MongoDB installation.
- The documented transaction/E2E database is a dedicated loopback replica set at `127.0.0.1:27018`, database `rentloop_test`.
- Do not point seed, integration, or E2E tests at production or shared MongoDB data. Test setup refuses non-loopback hosts and databases other than `rentloop_test`.
- The existing MongoDB service on port `27017` is separate and is not changed by the documented setup.
- Local seed accounts and their shared default password are for local development only. Never reuse them outside it.

## Start the isolated test replica set (Windows PowerShell)

1. In a PowerShell window, from the repository root, run:

   ```powershell
   npm run mongo:test
   ```

   Keep this window open. It runs a separate `mongod` bound to `127.0.0.1:27018` and stores data under `%LOCALAPPDATA%\RentLoop\mongo-rs0`.

2. In another PowerShell window, initialize the replica set once if it has not already been initialized:

   ```powershell
   mongosh "mongodb://127.0.0.1:27018/admin" --eval "rs.initiate()"
   ```

   Do not repeat initialization for an already initialized replica set. If port `27018` is occupied, inspect the specific listener before taking action; do not stop the existing MongoDB service.

3. Copy `server/.env.example` to `server/.env`, set a private JWT secret of at least 32 characters, and keep the MongoDB URI on the local test database. Cloudinary variables can remain blank for tests that cover the unavailable-provider behavior.

## Seeded accounts

`npm run seed` provisions local-only scenario data in the guarded `rentloop_test` database:

- `renter@rentloop.test`
- `owner@rentloop.test`
- `admin@rentloop.test`
- Default password: `RentLoopLocal!2026` (override using `RENTLOOP_SEED_PASSWORD`)

The seed refuses production mode, non-loopback MongoDB hosts, and databases other than `rentloop_test`. It does not delete unrelated data. Playwright setup/teardown cleans only its E2E-prefixed users and test fixtures.

## Validation commands

From the repository root:

```powershell
npm test
$env:MONGODB_TEST_URI = "mongodb://127.0.0.1:27018/rentloop_test?replicaSet=rs0"
npm run test:integration
npm run test:e2e
npm run build
git diff --check
```

The unit test command intentionally skips its database-backed case when `MONGODB_TEST_URI` is unset. The explicit integration command requires the running replica set. E2E starts its own API/frontend on `5010`/`5174` and uses the same guarded database; it does not reuse the normal development servers.

## Latest verified results

| Command | Result |
| --- | --- |
| `npm test` without `MONGODB_TEST_URI` | 44 passed, 0 failed, 1 database-backed test skipped. |
| `npm run test:integration` with the loopback URI above | 8 passed, 0 failed, 0 skipped. |
| `npm run test:e2e` with the loopback URI above | 5 passed, 0 failed. |
| `npm run build` | Passed. |
| `git diff --check` | Passed; line-ending conversion warnings only. |

Run all validations again after changing code; these recorded results describe the current verified workspace at the time this guide was updated.
