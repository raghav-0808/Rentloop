import test from "node:test";
import assert from "node:assert/strict";
import { validationResult } from "express-validator";
import { bookingStatusRule } from "../validators/bookingValidators.js";

test("booking status validation permits the active transition", async () => {
  const request = { body: { bookingStatus: "active" } };
  await Promise.all(bookingStatusRule.map((rule) => rule.run(request)));
  assert.equal(validationResult(request).isEmpty(), true);
});
