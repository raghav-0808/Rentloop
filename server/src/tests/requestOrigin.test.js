import test from "node:test";
import assert from "node:assert/strict";
import { createRequestOriginGuard } from "../middleware/requestOrigin.js";

const productionGuard = createRequestOriginGuard({
  nodeEnv: "production",
  clientUrl: "https://rentloop.example",
});

function checkRequest(guard, method, headers = {}) {
  let error;
  const req = {
    method,
    get(name) {
      return headers[name.toLowerCase()];
    },
  };
  guard(req, {}, (nextError) => {
    error = nextError;
  });
  return error;
}

test("production mutation requests require the configured browser origin", () => {
  assert.equal(checkRequest(productionGuard, "POST", { origin: "https://rentloop.example" }), undefined);
  assert.equal(checkRequest(productionGuard, "PATCH", { referer: "https://rentloop.example/profile" }), undefined);
  assert.equal(checkRequest(productionGuard, "DELETE", { origin: "https://attacker.example" }).statusCode, 403);
  assert.equal(checkRequest(productionGuard, "POST").statusCode, 403);
});

test("safe methods and non-production mutation requests are not blocked", () => {
  assert.equal(checkRequest(productionGuard, "GET"), undefined);
  const developmentGuard = createRequestOriginGuard({
    nodeEnv: "development",
    clientUrl: "http://localhost:5173",
  });
  assert.equal(checkRequest(developmentGuard, "POST"), undefined);
});
