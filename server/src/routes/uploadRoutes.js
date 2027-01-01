import { Router } from "express";
import { deleteUploadedImages, uploadImages } from "../controllers/uploadController.js";
import { authenticate } from "../middleware/auth.js";
import upload, { validateUploadedImages } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { deleteUploadedImagesRules } from "../validators/uploadValidators.js";

const router = Router();
router.post("/images", authenticate, upload.array("images", 4), validateUploadedImages, uploadImages);
router.delete("/images", authenticate, deleteUploadedImagesRules, validate, deleteUploadedImages);

export default router;
