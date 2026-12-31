import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { authenticateUser, createAuthToken, publicUserProjection, registerUser } from "../services/authService.js";

const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === "production",
  sameSite: "lax",
  path: "/",
  ...(env.cookieDomain ? { domain: env.cookieDomain } : {}),
};

function setTokenCookie(res, token) {
  const { exp } = jwt.decode(token);
  res.cookie("rentloop_token", token, {
    ...cookieOptions,
    maxAge: Math.max(0, exp * 1000 - Date.now()),
  });
}

export const register = asyncHandler(async (req, res) => {
  const user = await registerUser(req.body);
  setTokenCookie(res, createAuthToken(user));
  res.status(201).json({ success: true, message: "Account created.", data: { user } });
});

export const login = asyncHandler(async (req, res) => {
  const user = await authenticateUser(req.body.email, req.body.password);
  setTokenCookie(res, createAuthToken(user));
  res.json({
    success: true,
    message: "Signed in.",
    data: { user: user.toObject({ versionKey: false, transform: (_doc, value) => { delete value.passwordHash; return value; } }) },
  });
});

export function logout(req, res) {
  res.clearCookie("rentloop_token", cookieOptions);
  res.json({ success: true, message: "Signed out." });
}

export const getCurrentUser = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const fields = ["name", "phone", "avatar", "address", "city", "state", "pincode"];
  const updates = Object.fromEntries(fields.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
  const user = await User.findByIdAndUpdate(req.user.id, { $set: updates }, {
    returnDocument: "after",
    runValidators: true,
    select: publicUserProjection,
  });
  res.json({ success: true, message: "Profile updated.", data: { user } });
});

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).select("+passwordHash");
  if (!(await bcrypt.compare(req.body.currentPassword, user.passwordHash))) {
    throw new ApiError(400, "Current password is incorrect.");
  }
  user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
  await user.save();
  setTokenCookie(res, createAuthToken(user));
  res.json({ success: true, message: "Password changed." });
});

export const setAccountStatus = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.user.id,
    { isActive: req.body.isActive },
    { returnDocument: "after", select: publicUserProjection },
  );
  if (!req.body.isActive) res.clearCookie("rentloop_token", cookieOptions);
  res.json({ success: true, message: "Account status updated.", data: { user } });
});
