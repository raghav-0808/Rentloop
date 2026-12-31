import test from "node:test";
import assert from "node:assert/strict";

process.env.MONGODB_URI ||= "mongodb://127.0.0.1:27017/rentloop-test";
process.env.JWT_SECRET ||= "test-secret-that-is-at-least-thirty-two-characters";
process.env.CLIENT_URL ||= "http://localhost:5173";
process.env.NODE_ENV ||= "test";

const { calculateBookingAmounts } = await import("../services/bookingService.js");

test("booking totals are calculated from server-controlled price inputs", () => {
  assert.deepEqual(calculateBookingAmounts(100, 250, 3, 0.1), {
    rentalAmount: 300,
    securityDeposit: 250,
    platformFee: 30,
    totalAmount: 580,
  });
});

test("booking totals handle zero deposit and fractional fee rounding", () => {
  assert.deepEqual(calculateBookingAmounts(99.99, 0, 1, 0.075), {
    rentalAmount: 99.99,
    securityDeposit: 0,
    platformFee: 7.5,
    totalAmount: 107.49,
  });
});

test("booking totals handle undefined deposit safely", () => {
  assert.deepEqual(calculateBookingAmounts(200, undefined, 2, 0.1), {
    rentalAmount: 400,
    securityDeposit: 0,
    platformFee: 40,
    totalAmount: 440,
  });
});
