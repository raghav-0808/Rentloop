import { Router } from "express";
import { changePassword, getCurrentUser, login, logout, register, setAccountStatus, updateProfile } from "../controllers/authController.js";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { changePasswordRules, loginRules, profileRules, registerRules } from "../validators/authValidators.js";

const router = Router();

router.post("/register", registerRules, validate, register);
router.post("/login", loginRules, validate, login);
router.post("/logout", logout);
router.get("/me", authenticate, getCurrentUser);
router.patch("/profile", authenticate, profileRules, validate, updateProfile);
router.patch("/password", authenticate, changePasswordRules, validate, changePassword);
router.patch("/account-status", authenticate, (req, res, next) => {
  if (typeof req.body.isActive !== "boolean") return res.status(400).json({ success: false, message: "isActive must be a boolean." });
  return setAccountStatus(req, res, next);
});

export default router;
