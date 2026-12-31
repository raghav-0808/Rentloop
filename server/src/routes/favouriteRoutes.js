import { Router } from "express";
import { param } from "express-validator";
import { addFavourite, listFavourites, removeFavourite } from "../controllers/favouriteController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";

const router = Router();
router.use(authenticate);
router.get("/", listFavourites);
router.post("/:productId", param("productId").isMongoId(), validate, addFavourite);
router.delete("/:productId", param("productId").isMongoId(), validate, removeFavourite);

export default router;
