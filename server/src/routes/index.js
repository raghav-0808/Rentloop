import { Router } from "express";
import adminRoutes from "./adminRoutes.js";
import bookingRoutes from "./bookingRoutes.js";
import disputeRoutes from "./disputeRoutes.js";
import favouriteRoutes from "./favouriteRoutes.js";
import locationRoutes from "./locationRoutes.js";
import notificationRoutes from "./notificationRoutes.js";
import productRoutes from "./productRoutes.js";
import reviewRoutes from "./reviewRoutes.js";
import uploadRoutes from "./uploadRoutes.js";

const router = Router();
router.use("/products", productRoutes);
router.use("/bookings", bookingRoutes);
router.use("/reviews", reviewRoutes);
router.use("/favourites", favouriteRoutes);
router.use("/locations", locationRoutes);
router.use("/disputes", disputeRoutes);
router.use("/notifications", notificationRoutes);
router.use("/uploads", uploadRoutes);
router.use("/admin", adminRoutes);

export default router;
