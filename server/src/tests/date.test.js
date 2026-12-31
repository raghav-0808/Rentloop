import test from "node:test";
import assert from "node:assert/strict";
import { parseUtcDate, rentalDays } from "../utils/date.js";

test("parseUtcDate accepts valid calendar dates only", () => {
  assert.equal(parseUtcDate("2026-02-28").toISOString(), "2026-02-28T00:00:00.000Z");
  assert.equal(parseUtcDate("2024-02-29").toISOString(), "2024-02-29T00:00:00.000Z");
  assert.equal(parseUtcDate("2026-02-29"), null);
  assert.equal(parseUtcDate("2026-02-30"), null);
  assert.equal(parseUtcDate("2026-99-99"), null);
  assert.equal(parseUtcDate("2026-00-10"), null);
  assert.equal(parseUtcDate("2026-2-03"), null);
  assert.equal(parseUtcDate("not-a-date"), null);
  assert.equal(parseUtcDate(null), null);
  assert.equal(parseUtcDate(20260228), null);
});

test("rentalDays counts elapsed UTC days", () => {
  assert.equal(rentalDays(new Date("2026-05-01T00:00:00Z"), new Date("2026-05-04T00:00:00Z")), 3);
  assert.equal(rentalDays(new Date("2026-05-01T00:00:00Z"), new Date("2026-05-02T00:00:00Z")), 1);
  assert.equal(rentalDays(new Date("2024-02-28T00:00:00Z"), new Date("2024-03-01T00:00:00Z")), 2);
});
