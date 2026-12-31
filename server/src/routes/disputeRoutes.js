import { Router } from "express";
import { createDispute, getDispute, myDisputes } from "../controllers/disputeController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { createDisputeRules, disputeIdRule } from "../validators/disputeValidators.js";

const router = Router();
router.use(authenticate);
router.post("/", createDisputeRules, validate, createDispute);
router.get("/my-disputes", myDisputes);
router.get("/:id", disputeIdRule, validate, getDispute);

export default router;
