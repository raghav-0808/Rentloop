import { body } from "express-validator";

export const registerRules = [
  body("name").trim().isLength({ min: 2, max: 100 }),
  body("email").trim().isEmail().normalizeEmail(),
  body("password").isLength({ min: 10, max: 128 }),
];

export const loginRules = [
  body("email").trim().isEmail().normalizeEmail(),
  body("password").isString().notEmpty(),
];

export const profileRules = [
  body("name").optional().trim().isLength({ min: 2, max: 100 }),
  body("phone").optional({ nullable: true }).trim().isLength({ max: 20 }),
  body("avatar").optional({ nullable: true }).isURL({ protocols: ["https"], require_protocol: true }),
  body("address").optional().isObject(),
  body("address.address").optional({ nullable: true }).trim().isLength({ max: 200 }),
  body("address.city").optional({ nullable: true }).trim().isLength({ max: 100 }),
  body("address.state").optional({ nullable: true }).trim().isLength({ max: 100 }),
  body("address.pincode").optional({ nullable: true }).trim().isLength({ max: 12 }),
  body("city").optional({ nullable: true }).trim().isLength({ max: 100 }),
  body("state").optional({ nullable: true }).trim().isLength({ max: 100 }),
  body("pincode").optional({ nullable: true }).trim().isLength({ max: 12 }),
];

export const changePasswordRules = [
  body("currentPassword").isString().notEmpty(),
  body("newPassword").isString().isLength({ min: 10, max: 128 }),
];

export const accountStatusRules = [
  body("isActive").isBoolean({ strict: true }).withMessage("isActive must be a boolean."),
];
