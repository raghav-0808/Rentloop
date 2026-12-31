import { Router } from "express";
import { body, param } from "express-validator";
import { createReview, productReviews } from "../controllers/reviewController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();

router.post(
  "/",
  authenticate,
  body("booking").isMongoId(),
  body("rating").isInt({ min: 1, max: 5 }),
  body("comment").optional({ nullable: true }).isString().isLength({ max: 2000 }),
  validate,
  createReview,
);
router.get(
  "/product/:productId",
  param("productId").isMongoId(),
  validate,
  productReviews,
);

export default router;
