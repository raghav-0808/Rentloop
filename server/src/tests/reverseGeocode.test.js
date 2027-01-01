import test from "node:test";
import assert from "node:assert/strict";
import { createReverseGeocoder } from "../services/reverseGeocodeService.js";

test("reverse geocoding maps settlement details and coalesces cached coordinates", async () => {
  let calls = 0;
  const reverseGeocode = createReverseGeocoder({
    fetchImpl: async (url, options) => {
      calls += 1;
      assert.equal(url.searchParams.get("format"), "jsonv2");
      assert.equal(url.searchParams.get("email"), "qa@rentloop.example");
      assert.equal(options.headers["User-Agent"], "RentLoop test");
      return {
        ok: true,
        json: async () => ({
          address: { town: "Bengaluru", state: "Karnataka", country: "India" },
        }),
      };
    },
    userAgent: "RentLoop test",
    contactEmail: "qa@rentloop.example",
    minIntervalMs: 0,
  });

  const [first, nearby] = await Promise.all([
    reverseGeocode(12.97161, 77.59461),
    reverseGeocode(12.97162, 77.59462),
  ]);

  assert.equal(calls, 1);
  assert.deepEqual(first, {
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    latitude: 12.97161,
    longitude: 77.59461,
  });
  assert.deepEqual(nearby, first);
});

test("reverse geocoding serializes provider requests at the configured interval", async () => {
  let currentTime = 0;
  const waits = [];
  const reverseGeocode = createReverseGeocoder({
    fetchImpl: async () => ({
      ok: true,
      json: async () => ({ address: { city: "Test City", country: "Test Country" } }),
    }),
    minIntervalMs: 1000,
    now: () => currentTime,
    wait: async (milliseconds) => {
      waits.push(milliseconds);
      currentTime += milliseconds;
    },
  });

  await Promise.all([
    reverseGeocode(10, 20),
    reverseGeocode(30, 40),
  ]);

  assert.deepEqual(waits, [1000]);
});

test("reverse geocoding surfaces missing settlements and provider failures", async () => {
  const noCity = createReverseGeocoder({
    fetchImpl: async () => ({ ok: true, json: async () => ({ address: { country: "India" } }) }),
    minIntervalMs: 0,
  });
  const unavailable = createReverseGeocoder({
    fetchImpl: async () => ({ ok: false, status: 429 }),
    minIntervalMs: 0,
  });
  const networkFailure = createReverseGeocoder({
    fetchImpl: async () => { throw new Error("Provider network details are private."); },
    minIntervalMs: 0,
  });

  await assert.rejects(noCity(12, 77), { statusCode: 422 });
  await assert.rejects(unavailable(12, 77), { statusCode: 502 });
  await assert.rejects(networkFailure(12, 77), { statusCode: 502 });
});
