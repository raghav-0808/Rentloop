import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { changePassword, getCurrentUser, login, logout, register, setAccountStatus, updateProfile } from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { accountStatusRules, changePasswordRules, loginRules, profileRules, registerRules } from "../validators/authValidators.js";

const router = Router();
const credentialRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});

router.post("/register", credentialRateLimit, registerRules, validate, register);
router.post("/login", credentialRateLimit, loginRules, validate, login);
router.post("/logout", logout);
router.get("/me", authenticate, getCurrentUser);
router.patch("/profile", authenticate, profileRules, validate, updateProfile);
router.patch("/password", authenticate, changePasswordRules, validate, changePassword);
router.patch("/account-status", authenticate, accountStatusRules, validate, setAccountStatus);

export default router;
