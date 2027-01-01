# Phase 3.3 — Browser End-to-End Verification

## Result

**PASS:** 5 Playwright browser tests passed, 0 failed. The suite ran against a separate local API/frontend pair and a guarded loopback replica-set database; it did not reuse or stop the existing app on ports `5000`/`5173`.

## Coverage

| Browser workflow | Result |
| --- | --- |
| Register, restore cookie session, update profile/password, logout/login, protect renter from admin page | PASS |
| Search, category/city/price filters, sorting, grid/list display, product details, wishlist | PASS |
| Submit rental request, owner approval, renter cancellation | PASS |
| Request return, owner confirms return, completed booking and eligible review submission/display | PASS |
| Notification read-one/read-all behavior | PASS |
| Owner listing creation/editing, immediate public listing visibility, admin user activation/listing availability, dispute resolution | PASS |
| Owner availability pause/resume controls | PASS |
| Missing Cloudinary configuration is displayed and failed upload creates no listing | PASS |
| Responsive navigation and no horizontal overflow at 375, 430, 768, 1366, and 1920 pixels; mobile menu is checked through tablet width | PASS |
| Exact six-color CSS tokens and matching HTML theme color | PASS |

Test source: `e2e/rentloop.spec.js`. Playwright setup and database safety checks are in `playwright.config.mjs`, `e2e/global-setup.mjs`, `e2e/global-teardown.mjs`, and `e2e/testDatabase.mjs`.

## Command and result

```powershell
$env:MONGODB_TEST_URI = "mongodb://127.0.0.1:27018/rentloop_test?replicaSet=rs0"
npm run test:e2e
```

**Result:** 5 passed, 0 failed. Playwright used the installed Microsoft Edge browser. The suite starts test-only servers on ports `5010` and `5174`, generates an ephemeral JWT secret, and blanks Cloudinary credentials.

The logged `Image uploads are not configured` API error in the missing-credentials scenario is expected; the browser test asserts the 503 is shown and that the listing was not created.

## Boundaries

- These are local browser tests with seeded test accounts, not production-user tests.
- Live Cloudinary upload/deletion remains unverified without credentials; see [Phase 3.2](PHASE_3_2_CLOUDINARY_REPORT.md).
- This suite does not establish that payment processing or live Socket.IO updates exist.
