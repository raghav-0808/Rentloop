# Phase 3.1 — MongoDB Transaction Verification

## Result

**COMPLETE for the tested workflows.** Booking and dispute operations were exercised against an isolated local MongoDB replica set. The pre-existing MongoDB service and databases on port `27017` were not modified.

## Test database isolation

- Dedicated URI: `mongodb://127.0.0.1:27018/rentloop_test?replicaSet=rs0`
- Bound to loopback only; uses `%LOCALAPPDATA%\RentLoop\mongo-rs0`.
- `server/scripts/start-test-mongodb.ps1` launches the separate instance.
- `server/src/utils/localTestDatabase.js` rejects non-loopback hosts and databases other than `rentloop_test` for guarded test/seed workflows.
- Playwright additionally checks the database URI before setup and teardown.

## Transaction scenarios verified

The database-backed suite in `server/src/tests/integration.test.js` passed all 8 tests. Its transaction workflow verifies:

- Transaction-backed booking lifecycle and authorized owner decisions.
- Server-controlled rental amounts and booking date validation.
- Rejection of self-booking without leaving a partial booking behind.
- Prevention of overlapping confirmed bookings, including concurrent confirmation attempts where only one may succeed.
- Return request and owner confirmation behavior.
- Transaction-backed dispute creation.
- Participant/ownership enforcement on booking operations.

The same suite verifies review eligibility, duplicate/invalid review rejection and averages; listing asset ownership and immediate visibility; admin authorization/listing availability and dispute resolution; recipient-scoped notifications; and upload validation/configuration errors.

## Commands and results

```powershell
$env:MONGODB_TEST_URI = "mongodb://127.0.0.1:27018/rentloop_test?replicaSet=rs0"
npm run test:integration
```

**Result:** 8 passed, 0 failed, 0 skipped.

`npm test` was also run with `MONGODB_TEST_URI` unset: 44 passed, 0 failed, and the database-backed test was skipped as expected.

## Remaining limitations

- These results cover a local replica set, not a production or hosted MongoDB deployment.
- Payment authorization/capture is not implemented. Booking transaction success must not be interpreted as payment success.
- Real Cloudinary calls are not part of this report; see [Phase 3.2](PHASE_3_2_CLOUDINARY_REPORT.md).

See [the project testing guide](PROJECT_TESTING_GUIDE.md) for safe local setup and teardown guidance.
