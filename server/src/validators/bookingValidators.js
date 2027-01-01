import { body, param, query } from "express-validator";
import { BOOKING_STATUSES } from "../constants/index.js";

export const createBookingRules = [
  body("product").isMongoId(),
  body("startDate").isISO8601({ strict: true, strictSeparator: true }),
  body("endDate").isISO8601({ strict: true, strictSeparator: true }),
];

export const bookingIdRule = [param("id").isMongoId()];

export const bookingStatusRule = [
  body("bookingStatus").isIn(["confirmed", "rejected", "cancelled", "active"]),
];

export const bookingReturnStatusRule = [
  body("returnStatus").isIn(["return_requested", "returned"]),
];

export const bookingListQueryRules = [
  query("status").optional().isIn(BOOKING_STATUSES),
];
