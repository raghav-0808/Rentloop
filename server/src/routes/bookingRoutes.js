import { Router } from "express";
import { create, getOne, myRentals, myRequests, updateStatus } from "../controllers/bookingController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { bookingIdRule, bookingStatusRule, createBookingRules } from "../validators/bookingValidators.js";

const router = Router();

router.use(authenticate);
router.post("/", createBookingRules, validate, create);
router.get("/my-rentals", myRentals);
router.get("/my-requests", myRequests);
router.get("/:id", bookingIdRule, validate, getOne);
router.patch("/:id/status", bookingIdRule, bookingStatusRule, validate, updateStatus);

export default router;
