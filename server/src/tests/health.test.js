import test from "node:test";
import assert from "node:assert/strict";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/rentloop-test";
process.env.JWT_SECRET ||= "test-secret-that-is-at-least-thirty-two-characters";
process.env.CLIENT_URL ||= "http://localhost:5173";
process.env.NODE_ENV ||= "test";

const { default: app } = await import("../app.js");
const { default: request } = await import("supertest");

test("health endpoint returns a successful API response", async () => {
  const response = await request(app).get("/api/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, "ok");
});

test("root endpoint describes the running API", async () => {
  const response = await request(app).get("/");
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.name, "RentLoop API");
});

test("unknown routes return a consistent 404 response", async () => {
  const response = await request(app).get("/api/not-a-route");
  assert.equal(response.status, 404);
  assert.equal(response.body.success, false);
});

test("registration rejects invalid input before reaching persistence", async () => {
  const response = await request(app).post("/api/auth/register").send({ email: "not-an-email" });
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.ok(response.body.errors.length > 0);
});

test("session restoration is not blocked by the credential rate limit", async () => {
  const responses = await Promise.all(
    Array.from({ length: 31 }, () => request(app).get("/api/auth/me")),
  );

  assert.ok(responses.every((response) => response.status === 401));
});

test("product filters reject invalid numeric bounds", async () => {
  const response = await request(app).get("/api/products?minPrice=invalid");
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test("reverse geocoding rejects invalid coordinates before calling the provider", async () => {
  const response = await request(app).get("/api/locations/reverse?latitude=91&longitude=181");
  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test("owner listing details require authentication", async () => {
  const response = await request(app).get("/api/products/my-listings/507f1f77bcf86cd799439011");
  assert.equal(response.status, 401);
  assert.equal(response.body.success, false);
});
