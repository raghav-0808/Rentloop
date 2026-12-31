import test from "node:test";
import assert from "node:assert/strict";
import { validationResult } from "express-validator";
import { productQueryRules } from "../validators/productValidators.js";

test("product query validation accepts the supported sort modes only", async () => {
  for (const sort of ["newest", "price_asc", "price_desc", "popular"]) {
    const request = { query: { sort } };
    await Promise.all(productQueryRules.map((rule) => rule.run(request)));
    assert.equal(validationResult(request).isEmpty(), true, sort);
  }

  const invalidRequest = { query: { sort: "random" } };
  await Promise.all(productQueryRules.map((rule) => rule.run(invalidRequest)));
  assert.equal(validationResult(invalidRequest).isEmpty(), false);
});
