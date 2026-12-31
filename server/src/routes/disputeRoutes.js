import { Router } from "express";
import { body, param } from "express-validator";
import { createDispute, getDispute, myDisputes } from "../controllers/disputeController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);
router.post(
  "/",
  body("booking").isMongoId(),
  body("reason").isIn(["damage", "late_return", "item_not_as_described", "payment", "other"]),
  body("description").trim().isLength({ min: 10, max: 3000 }),
  body("evidenceImages").optional().isArray({ max: 8 }),
  body("evidenceImages.*").optional().isURL({ protocols: ["https"], require_protocol: true }),
  validate,
  createDispute,
);
router.get("/my-disputes", myDisputes);
router.get("/:id", param("id").isMongoId(), validate, getDispute);

export default router;
