# Phase 3.2 — Cloudinary Asset Lifecycle

## Result

**PARTIAL.** Server-side configuration checks, secure upload handling, ownership validation, persistence metadata, and cleanup behavior are implemented. A real upload/deletion round trip is **not verified** because Cloudinary credentials are not configured.

## Implemented safeguards and behavior

- Cloudinary credentials are read by the server only from `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.
- Uploads are authenticated and stored under `rentloop/<user-id>/`.
- Accepted files are restricted by content signature to JPEG, PNG, and WebP; uploads require at least 1 image and are limited to 4 files per request at 5 MB per file.
- Images use secure URLs and a size/quality transformation.
- If Cloudinary is unconfigured, the API returns an explicit 503 rather than a fake URL or success response.
- If a multi-image upload partially fails, already-uploaded assets are cleaned up; cleanup failures are logged and surfaced as an error.
- Product records retain Cloudinary `publicId` metadata privately in `imageAssets` while public product responses continue exposing image URLs only.
- Public IDs are checked against the authenticated owner's folder and asset URLs are checked against HTTPS Cloudinary URL metadata.
- Replaced/removed assets are cleaned up after successful product updates. The cleanup route is authenticated and owner-scoped.
- Listing creation/editing supports retaining and removing existing assets. A failed upload prevents a false listing success.

Relevant implementation: `server/src/services/cloudinaryService.js`, `server/src/controllers/uploadController.js`, `server/src/routes/uploadRoutes.js`, `server/src/middleware/upload.js`, `server/src/validators/uploadValidators.js`, `server/src/models/Product.js`, `server/src/controllers/productController.js`, `client/src/pages/ListingFormPage.jsx`, and `client/src/pages/MyListingsPage.jsx`.

## Verification

- Unit tests in `server/src/tests/cloudinaryAssets.test.js` verify owner-folder restriction and URL/public-ID matching.
- Integration tests verify private asset metadata, invalid file handling, and the explicit missing-configuration response.
- The Playwright missing-configuration case verifies the UI reports the failure and that no listing is created.
- `npm run test:integration`: 8 passed, 0 failed.
- `npm run test:e2e`: 5 passed, 0 failed.

Cloudinary credentials were deliberately blank during these test runs. **No live Cloudinary upload, replacement, or deletion was attempted.**

## Environment required for a live test

Configure these variables in the server's local environment only:

```dotenv
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Do not place the API secret in `client/.env`, Vite variables, source code, or browser requests. After adding non-production credentials, verify upload, returned secure URL/public ID persistence, replacement, and deletion from the matching owner account.
