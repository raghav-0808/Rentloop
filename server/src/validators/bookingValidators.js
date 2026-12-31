import { body, param } from "express-validator";

export const createBookingRules = [
  body("product").isMongoId(),
  body("startDate").isISO8601({ strict: true, strictSeparator: true }),
  body("endDate").isISO8601({ strict: true, strictSeparator: true }),
];

export const bookingIdRule = [param("id").isMongoId()];

export const bookingStatusRule = [
  body("bookingStatus").isIn(["confirmed", "rejected", "cancelled", "active", "completed"]),
];
