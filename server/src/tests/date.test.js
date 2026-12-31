import test from "node:test";
import assert from "node:assert/strict";
import { parseUtcDate, rentalDays } from "../utils/date.js";

test("parseUtcDate accepts valid calendar dates only", () => {
  assert.equal(parseUtcDate("2026-02-28").toISOString(), "2026-02-28T00:00:00.000Z");
  assert.equal(parseUtcDate("2026-02-30"), null);
  assert.equal(parseUtcDate("2026-2-03"), null);
});

test("rentalDays counts elapsed UTC days", () => {
  assert.equal(rentalDays(new Date("2026-05-01T00:00:00Z"), new Date("2026-05-04T00:00:00Z")), 3);
});
