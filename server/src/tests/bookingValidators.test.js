import test from "node:test";
import assert from "node:assert/strict";
import { validationResult } from "express-validator";
import { bookingReturnStatusRule, bookingStatusRule } from "../validators/bookingValidators.js";

test("booking status validation permits the active transition", async () => {
  const request = { body: { bookingStatus: "active" } };
  await Promise.all(bookingStatusRule.map((rule) => rule.run(request)));
  assert.equal(validationResult(request).isEmpty(), true);
});

test("booking status validation does not permit direct completion", async () => {
  const request = { body: { bookingStatus: "completed" } };
  await Promise.all(bookingStatusRule.map((rule) => rule.run(request)));
  assert.equal(validationResult(request).isEmpty(), false);
});

test("return status validation accepts only supported return actions", async () => {
  for (const returnStatus of ["return_requested", "returned"]) {
    const request = { body: { returnStatus } };
    await Promise.all(bookingReturnStatusRule.map((rule) => rule.run(request)));
    assert.equal(validationResult(request).isEmpty(), true);
  }
});
