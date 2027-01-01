import test from "node:test";
import assert from "node:assert/strict";
import { validationResult } from "express-validator";
import { productQueryRules, productRules } from "../validators/productValidators.js";
import { createDisputeRules } from "../validators/disputeValidators.js";
import { createReviewRules } from "../validators/reviewValidators.js";
import { accountStatusRules } from "../validators/authValidators.js";

async function runRules(rules, data) {
  const req = { body: data.body || {}, query: data.query || {}, params: data.params || {} };
  await Promise.all(rules.map((rule) => rule.run(req)));
  return validationResult(req);
}

test("productQueryRules rejects maxPrice lower than minPrice", async () => {
  const result = await runRules(productQueryRules, { query: { minPrice: "500", maxPrice: "100" } });
  assert.equal(result.isEmpty(), false);
});

test("productQueryRules accepts valid minPrice and maxPrice bounds", async () => {
  const result = await runRules(productQueryRules, { query: { minPrice: "100", maxPrice: "500", search: "camera" } });
  assert.equal(result.isEmpty(), true);
});

test("productRules validates location coordinate pairs and ranges", async () => {
  const base = {
    title: "Location test item",
    description: "A sufficiently detailed description for this listing.",
    category: "Cameras",
    condition: "good",
    city: "Bengaluru",
    dailyPrice: 500,
    images: ["https://example.com/listing-image.jpg"],
  };
  const valid = await runRules(productRules, {
    body: { ...base, state: "Karnataka", country: "India", latitude: "12.97", longitude: "77.59" },
  });
  const partial = await runRules(productRules, { body: { ...base, latitude: "12.97" } });
  const outOfRange = await runRules(productRules, {
    body: { ...base, latitude: "91", longitude: "77.59" },
  });

  assert.equal(valid.isEmpty(), true);
  assert.equal(partial.isEmpty(), false);
  assert.equal(outOfRange.isEmpty(), false);
});

test("productRules requires between 1 and 4 listing photos", async () => {
  const base = {
    title: "Photo limit test item",
    description: "A sufficiently detailed description for this listing.",
    category: "Cameras",
    condition: "good",
    city: "Bengaluru",
    dailyPrice: 500,
  };
  const missing = await runRules(productRules, { body: base });
  const tooMany = await runRules(productRules, {
    body: { ...base, images: Array.from({ length: 5 }, (_, index) => `https://example.com/${index}.jpg`) },
  });
  const withinLimit = await runRules(productRules, {
    body: { ...base, images: ["https://example.com/one.jpg", "https://example.com/two.jpg", "https://example.com/three.jpg", "https://example.com/four.jpg"] },
  });

  assert.equal(missing.isEmpty(), false);
  assert.equal(tooMany.isEmpty(), false);
  assert.equal(withinLimit.isEmpty(), true);
});

test("productRules rejects excessive specifications count", async () => {
  const specifications = Object.fromEntries(Array.from({ length: 31 }, (_, idx) => [`k${idx}`, "v"]));
  const result = await runRules(productRules, {
    body: {
      title: "Valid Title",
      description: "A sufficiently detailed description for this listing.",
      category: "Cameras",
      condition: "good",
      city: "Bengaluru",
      dailyPrice: 500,
      images: ["https://example.com/listing-image.jpg"],
      specifications,
    },
  });
  assert.equal(result.isEmpty(), false);
});

test("createDisputeRules enforces HTTPS evidence images and valid reason", async () => {
  const bad = await runRules(createDisputeRules, {
    body: {
      booking: "507f1f77bcf86cd799439011",
      reason: "invalid_reason",
      description: "Too short",
      evidenceImages: ["http://insecure.example/image.jpg"],
    },
  });
  assert.equal(bad.isEmpty(), false);

  const ok = await runRules(createDisputeRules, {
    body: {
      booking: "507f1f77bcf86cd799439011",
      reason: "damage",
      description: "The lens cap was cracked on return.",
      evidenceImages: ["https://example.com/photo.jpg"],
    },
  });
  assert.equal(ok.isEmpty(), true);
});

test("createReviewRules enforces rating between 1 and 5", async () => {
  assert.equal((await runRules(createReviewRules, { body: { booking: "507f1f77bcf86cd799439011", rating: 0 } })).isEmpty(), false);
  assert.equal((await runRules(createReviewRules, { body: { booking: "507f1f77bcf86cd799439011", rating: 6 } })).isEmpty(), false);
  assert.equal((await runRules(createReviewRules, { body: { booking: "507f1f77bcf86cd799439011", rating: 5, comment: "Great rental!" } })).isEmpty(), true);
});

test("accountStatusRules requires strict boolean isActive", async () => {
  assert.equal((await runRules(accountStatusRules, { body: { isActive: "true" } })).isEmpty(), false);
  assert.equal((await runRules(accountStatusRules, { body: { isActive: false } })).isEmpty(), true);
});
