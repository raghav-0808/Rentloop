import test from "node:test";
import assert from "node:assert/strict";
import { hasValidImageSignature } from "../middleware/upload.js";

test("image signature validation accepts matching JPEG, PNG, and WebP content", () => {
  const webp = Buffer.alloc(12);
  webp.write("RIFF", 0, "ascii");
  webp.write("WEBP", 8, "ascii");

  assert.equal(hasValidImageSignature(Buffer.from([0xff, 0xd8, 0xff, 0x00]), "image/jpeg"), true);
  assert.equal(hasValidImageSignature(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), "image/png"), true);
  assert.equal(hasValidImageSignature(webp, "image/webp"), true);
});

test("image signature validation rejects mislabeled, unsupported, or incomplete content", () => {
  assert.equal(hasValidImageSignature(Buffer.from("not an image"), "image/png"), false);
  assert.equal(hasValidImageSignature(Buffer.from([0xff, 0xd8, 0xff]), "image/webp"), false);
  assert.equal(hasValidImageSignature(Buffer.from([0x89, 0x50]), "image/png"), false);
  assert.equal(hasValidImageSignature(Buffer.from([1, 2, 3]), "text/plain"), false);
});
