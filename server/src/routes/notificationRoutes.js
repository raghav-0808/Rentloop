import { Router } from "express";
import { param } from "express-validator";
import { listNotifications, markNotificationRead } from "../controllers/notificationController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);
router.get("/", listNotifications);
router.patch("/:id/read", param("id").isMongoId(), validate, markNotificationRead);

export default router;
