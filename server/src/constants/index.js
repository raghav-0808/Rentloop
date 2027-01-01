export const USER_ROLES = Object.freeze(["renter", "owner", "admin"]);

export const BOOKING_STATUSES = Object.freeze([
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "active",
  "completed",
]);

export const PAYMENT_STATUSES = Object.freeze([
  "pending",
  "paid",
  "refunded",
  "failed",
]);

export const RETURN_STATUSES = Object.freeze([
  "not_started",
  "return_requested",
  "returned",
  "under_inspection",
  "disputed",
]);

export const PRODUCT_STATUSES = Object.freeze([
  "pending",
  "approved",
  "rejected",
  "suspended",
]);

export const PUBLIC_PRODUCT_STATUSES = Object.freeze(["approved", "pending"]);
export const ADMIN_PRODUCT_STATUSES = Object.freeze(["approved", "suspended"]);
