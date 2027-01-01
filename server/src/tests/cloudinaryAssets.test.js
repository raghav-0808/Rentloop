import test from "node:test";
import assert from "node:assert/strict";
import {
  assertOwnedCloudinaryAssets,
  assertOwnedCloudinaryPublicIds,
} from "../services/cloudinaryService.js";

const ownerId = "65f0a0a0a0a0a0a0a0a0a0a0";
const publicId = `rentloop/${ownerId}/camera`;
const imageUrl = `https://res.cloudinary.com/demo/image/upload/c_limit,h_1200,q_auto,w_1600/v1234567890/${publicId}.webp`;

test("Cloudinary public IDs are constrained to the authenticated user's folder", () => {
  assert.deepEqual(assertOwnedCloudinaryPublicIds([publicId], ownerId), [publicId]);
  assert.throws(() => assertOwnedCloudinaryPublicIds(["rentloop/another-user/camera"], ownerId), /does not belong/);
  assert.throws(() => assertOwnedCloudinaryPublicIds([`${publicId}/../other`], ownerId), /invalid/);
  assert.throws(() => assertOwnedCloudinaryPublicIds([publicId, publicId], ownerId), /invalid/);
});

test("Cloudinary image metadata must match its secure URL and retained listing images", () => {
  assert.deepEqual(
    assertOwnedCloudinaryAssets([{ url: imageUrl, publicId }], ownerId, [imageUrl]),
    [{ url: imageUrl, publicId }],
  );
  assert.throws(() => assertOwnedCloudinaryAssets([{ url: imageUrl, publicId }], ownerId, []), /invalid/);
  assert.throws(() => assertOwnedCloudinaryAssets([{
    url: imageUrl.replace("/camera.webp", "/other.webp"),
    publicId,
  }], ownerId, [imageUrl.replace("/camera.webp", "/other.webp")]), /invalid/);
});
