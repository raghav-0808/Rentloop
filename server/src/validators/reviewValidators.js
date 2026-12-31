import { body, param } from "express-validator";

export const createReviewRules = [
  body("booking").isMongoId(),
  body("rating").isInt({ min: 1, max: 5 }),
  body("comment").optional({ nullable: true }).isString().trim().isLength({ max: 2000 }),
];

export const reviewProductIdRule = [param("productId").isMongoId()];
