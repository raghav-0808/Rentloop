import { body, param, query } from "express-validator";
import { ADMIN_PRODUCT_STATUSES, BOOKING_STATUSES, PRODUCT_STATUSES, USER_ROLES } from "../constants/index.js";
import { DISPUTE_STATUSES } from "./disputeValidators.js";

export const adminUserStatusRules = [
  param("id").isMongoId(),
  body("isActive").isBoolean({ strict: true }),
];

export const adminProductStatusRules = [
  param("id").isMongoId(),
  body("status").isIn(ADMIN_PRODUCT_STATUSES),
];

export const adminDisputeUpdateRules = [
  param("id").isMongoId(),
  body("status").isIn(DISPUTE_STATUSES),
  body("adminResponse").optional().isString().trim().isLength({ max: 3000 }),
  body("resolution").optional().isString().trim().isLength({ max: 3000 }),
];

export const adminListQueryRules = [
  query("role").optional().isIn(USER_ROLES),
  query("isActive").optional().isIn(["true", "false"]),
  query("status").optional().isIn([...PRODUCT_STATUSES, ...BOOKING_STATUSES, ...DISPUTE_STATUSES]),
  query("search").optional().isString().trim().isLength({ max: 80 }),
];
