import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { reverseLocation } from "../controllers/locationController.js";
import { validate } from "../middleware/validate.js";
import { reverseLocationRules } from "../validators/locationValidators.js";

const router = Router();
const reverseGeocodeRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

router.get("/reverse", reverseGeocodeRateLimit, reverseLocationRules, validate, reverseLocation);

export default router;
