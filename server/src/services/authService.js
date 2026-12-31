import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

const publicUserFields = "name email phone avatar role address city state pincode isVerified isActive createdAt";

export async function registerUser(input) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
  });
  return User.findById(user.id).select(publicUserFields);
}

export async function authenticateUser(email, password) {
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Email or password is incorrect.");
  }
  if (!user.isActive) throw new ApiError(403, "This account has been deactivated.");
  return user;
}

export function createAuthToken(user) {
  return jwt.sign({ sub: user.id }, env.jwtSecret, {
    algorithm: "HS256",
    expiresIn: env.jwtExpiresIn,
  });
}

export const publicUserProjection = publicUserFields;
