import { Router } from "express";
import { createProduct, deleteProduct, getMyProduct, getProduct, listMyProducts, listProducts, updateProduct, updateProductAvailability } from "../controllers/productController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { productAvailabilityRules, productIdRule, productQueryRules, productRules, productUpdateRules } from "../validators/productValidators.js";

const router = Router();

router.get("/", productQueryRules, validate, listProducts);
router.get("/my-listings", authenticate, listMyProducts);
router.get("/my-listings/:id", authenticate, productIdRule, validate, getMyProduct);
router.get("/:id", productIdRule, validate, getProduct);
router.post("/", authenticate, productRules, validate, createProduct);
router.patch("/:id/availability", authenticate, productIdRule, productAvailabilityRules, validate, updateProductAvailability);
router.patch("/:id", authenticate, productUpdateRules, productIdRule, validate, updateProduct);
router.delete("/:id", authenticate, productIdRule, validate, deleteProduct);

export default router;
