import { Router } from "express";
import { create, getOne, myRentals, myRequests, updateReturnStatus, updateStatus } from "../controllers/bookingController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { bookingIdRule, bookingListQueryRules, bookingReturnStatusRule, bookingStatusRule, createBookingRules } from "../validators/bookingValidators.js";

const router = Router();

router.use(authenticate);
router.post("/", createBookingRules, validate, create);
router.get("/my-rentals", bookingListQueryRules, validate, myRentals);
router.get("/my-requests", bookingListQueryRules, validate, myRequests);
router.get("/:id", bookingIdRule, validate, getOne);
router.patch("/:id/status", bookingIdRule, bookingStatusRule, validate, updateStatus);
router.patch("/:id/return-status", bookingIdRule, bookingReturnStatusRule, validate, updateReturnStatus);

export default router;
