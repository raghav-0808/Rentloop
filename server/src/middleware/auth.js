import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authenticate = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.rentloop_token;
  if (!token) throw new ApiError(401, "Authentication is required.");

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    throw new ApiError(401, "Your session is invalid or expired.");
  }

  const user = await User.findById(payload.sub).select("-passwordHash");
  if (!user || !user.isActive) throw new ApiError(401, "This account is unavailable.");
  req.user = user;
  next();
});

export function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, "You are not authorized to perform this action."));
    }
    return next();
  };
}
