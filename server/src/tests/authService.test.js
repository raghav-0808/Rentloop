import test from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/rentloop-test";
process.env.JWT_SECRET ||= "test-secret-that-is-at-least-thirty-two-characters";
process.env.CLIENT_URL ||= "http://localhost:5173";
process.env.NODE_ENV ||= "test";

const { createAuthToken } = await import("../services/authService.js");

test("createAuthToken signs an HS256 JWT with subject and expiry", () => {
  const token = createAuthToken({ id: "507f1f77bcf86cd799439011" });
  const header = JSON.parse(Buffer.from(token.split(".")[0], "base64url").toString("utf8"));
  const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });

  assert.equal(header.alg, "HS256");
  assert.equal(payload.sub, "507f1f77bcf86cd799439011");
  assert.ok(payload.exp > payload.iat);
});
