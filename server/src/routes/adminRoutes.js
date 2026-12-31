import { Router } from "express";
import { body, param } from "express-validator";
import {
  dashboard,
  listBookings,
  listDisputes,
  listProducts,
  listUsers,
  setUserStatus,
  updateProductStatus,
} from "../controllers/adminController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(authenticate, authorize("admin"));
router.get("/dashboard", dashboard);
router.get("/users", listUsers);
router.patch(
  "/users/:id/status",
  param("id").isMongoId(),
  body("isActive").isBoolean(),
  validate,
  setUserStatus,
);
router.get("/products", listProducts);
router.patch(
  "/products/:id/status",
  param("id").isMongoId(),
  body("status").isIn(["pending", "approved", "rejected", "suspended"]),
  validate,
  updateProductStatus,
);
router.get("/bookings", listBookings);
router.get("/disputes", listDisputes);

export default router;
