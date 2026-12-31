import Booking from "../models/Booking.js";
import Dispute from "../models/Dispute.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

export const dashboard = asyncHandler(async (req, res) => {
  const [users, products, bookings, openDisputes, pendingProducts] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
    Booking.countDocuments(),
    Dispute.countDocuments({ status: { $in: ["open", "under_review"] } }),
    Product.countDocuments({ status: "pending" }),
  ]);
  res.json({ success: true, data: { users, products, bookings, openDisputes, pendingProducts } });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = {};
  if (["renter", "owner", "admin"].includes(req.query.role)) filter.role = req.query.role;
  if (["true", "false"].includes(req.query.isActive)) filter.isActive = req.query.isActive === "true";
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const escaped = req.query.search.trim().slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [{ name: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).select("-passwordHash").sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, pagination: paginationMeta(page, limit, total) } });
});

export const setUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: req.body.isActive },
    { returnDocument: "after", runValidators: true, select: "-passwordHash" },
  );
  if (!user) throw new ApiError(404, "User not found.");
  res.json({ success: true, message: "User status updated.", data: { user } });
});

async function listResource(Model, req, populate) {
  const { page, limit, skip } = getPagination(req.query);
  const [items, total] = await Promise.all([
    Model.find({}).populate(populate).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Model.countDocuments(),
  ]);
  return { items, pagination: paginationMeta(page, limit, total) };
}

export const listProducts = asyncHandler(async (req, res) => {
  const data = await listResource(Product, req, { path: "owner", select: "name email" });
  res.json({ success: true, data });
});

export const updateProductStatus = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status, isAvailable: req.body.status === "approved" },
    { returnDocument: "after", runValidators: true },
  );
  if (!product) throw new ApiError(404, "Product not found.");
  res.json({ success: true, message: "Product status updated.", data: { product } });
});

export const listBookings = asyncHandler(async (req, res) => {
  const data = await listResource(Booking, req, [
    { path: "product", select: "title" },
    { path: "owner", select: "name email" },
    { path: "renter", select: "name email" },
  ]);
  res.json({ success: true, data });
});

export const listDisputes = asyncHandler(async (req, res) => {
  const data = await listResource(Dispute, req, { path: "booking", select: "owner renter product bookingStatus" });
  res.json({ success: true, data });
});
