import { Router } from "express";
import { create, getOne, myRentals, myRequests, updateStatus } from "../controllers/bookingController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { bookingIdRule, bookingListQueryRules, bookingStatusRule, createBookingRules } from "../validators/bookingValidators.js";

const router = Router();

router.use(authenticate);
router.post("/", createBookingRules, validate, create);
router.get("/my-rentals", bookingListQueryRules, validate, myRentals);
router.get("/my-requests", bookingListQueryRules, validate, myRequests);
router.get("/:id", bookingIdRule, validate, getOne);
router.patch("/:id/status", bookingIdRule, bookingStatusRule, validate, updateStatus);

export default router;
