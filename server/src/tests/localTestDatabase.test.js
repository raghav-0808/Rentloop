import test from "node:test";
import assert from "node:assert/strict";
import { isLocalTestMongoUri } from "../utils/localTestDatabase.js";

test("local test database guard accepts only loopback rentloop_test URIs", () => {
  assert.equal(isLocalTestMongoUri("mongodb://127.0.0.1:27017/rentloop_test"), true);
  assert.equal(isLocalTestMongoUri("mongodb://localhost:27017/rentloop_test?replicaSet=rs0"), true);
  assert.equal(isLocalTestMongoUri("mongodb://[::1]:27017/rentloop_test"), true);
  assert.equal(isLocalTestMongoUri("mongodb://127.0.0.1:27017/rentloop"), false);
  assert.equal(isLocalTestMongoUri("mongodb://db.example.com/rentloop_test"), false);
  assert.equal(isLocalTestMongoUri("mongodb+srv://localhost/rentloop_test"), false);
  assert.equal(isLocalTestMongoUri("not-a-mongodb-uri"), false);
});
