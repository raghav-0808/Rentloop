import { Router } from "express";
import { createReview, productReviews } from "../controllers/reviewController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createReviewRules, reviewProductIdRule } from "../validators/reviewValidators.js";

const router = Router();

router.post("/", authenticate, createReviewRules, validate, createReview);
router.get("/product/:productId", reviewProductIdRule, validate, productReviews);

export default router;
