import { body, param } from "express-validator";

export const DISPUTE_REASONS = Object.freeze([
  "damage",
  "late_return",
  "item_not_as_described",
  "payment",
  "other",
]);

export const DISPUTE_STATUSES = Object.freeze([
  "open",
  "under_review",
  "resolved",
  "rejected",
]);

export const createDisputeRules = [
  body("booking").isMongoId(),
  body("reason").isIn(DISPUTE_REASONS),
  body("description").trim().isLength({ min: 10, max: 3000 }),
  body("evidenceImages").optional().isArray({ max: 8 }),
  body("evidenceImages.*").optional().isURL({ protocols: ["https"], require_protocol: true }),
];

export const disputeIdRule = [param("id").isMongoId()];
