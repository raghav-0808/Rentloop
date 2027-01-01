import { Router } from "express";
import { body, param } from "express-validator";
import {
  dashboard,
  listBookings,
  listDisputes,
  listProducts,
  listUsers,
  setUserStatus,
  updateDispute,
  updateProductStatus,
} from "../controllers/adminController.js";
import { authenticate, authorize } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { ADMIN_PRODUCT_STATUSES } from "../constants/index.js";
import { adminDisputeUpdateRules } from "../validators/adminValidators.js";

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
  body("status").isIn(ADMIN_PRODUCT_STATUSES),
  validate,
  updateProductStatus,
);
router.get("/bookings", listBookings);
router.get("/disputes", listDisputes);
router.patch("/disputes/:id", adminDisputeUpdateRules, validate, updateDispute);

export default router;
