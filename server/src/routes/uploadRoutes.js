import { Router } from "express";
import { uploadImages } from "../controllers/uploadController.js";
import { authenticate } from "../middleware/auth.js";
import upload from "../middleware/upload.js";

const router = Router();
router.post("/images", authenticate, upload.array("images", 8), uploadImages);

export default router;
