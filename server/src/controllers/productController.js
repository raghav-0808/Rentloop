import Booking from "../models/Booking.js";
import Product from "../models/Product.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

const editableFields = ["title", "description", "category", "brand", "condition", "images", "city", "address", "dailyPrice", "weeklyPrice", "securityDeposit", "specifications"];

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { status: "approved", isAvailable: true };
  for (const key of ["city", "category", "condition"]) {
    if (typeof req.query[key] === "string" && req.query[key].trim()) filter[key] = req.query[key].trim();
  }
  if (req.query.minPrice !== undefined) filter.dailyPrice = { ...filter.dailyPrice, $gte: Number(req.query.minPrice) };
  if (req.query.maxPrice !== undefined) filter.dailyPrice = { ...filter.dailyPrice, $lte: Number(req.query.maxPrice) };
  if (req.query.search) filter.$text = { $search: String(req.query.search).slice(0, 100) };
  const [items, total] = await Promise.all([
    Product.find(filter).select("-bookingRevision").populate("owner", "name avatar city").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, pagination: paginationMeta(page, limit, total) } });
});

export const getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, status: "approved", isAvailable: true })
    .select("-bookingRevision").populate("owner", "name avatar city");
  if (!product) throw new ApiError(404, "Product not found.");
  res.json({ success: true, data: { product } });
});

export const createProduct = asyncHandler(async (req, res) => {
  const values = Object.fromEntries(editableFields.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
  const product = await Product.create({ ...values, owner: req.user.id, status: "pending" });
  res.status(201).json({ success: true, message: "Listing submitted for review.", data: { product } });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const values = Object.fromEntries(editableFields.filter((key) => req.body[key] !== undefined).map((key) => [key, req.body[key]]));
  const product = await Product.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.id },
    { $set: { ...values, status: "pending" } },
    { returnDocument: "after", runValidators: true },
  );
  if (!product) throw new ApiError(404, "Listing not found.");
  res.json({ success: true, message: "Listing updated and submitted for review.", data: { product } });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, owner: req.user.id });
  if (!product) throw new ApiError(404, "Listing not found.");
  const activeBooking = await Booking.exists({
    product: product.id,
    bookingStatus: { $in: ["pending", "confirmed", "active"] },
  });
  if (activeBooking) throw new ApiError(409, "Listings with pending or active bookings cannot be removed.");
  await product.deleteOne();
  res.json({ success: true, message: "Listing removed." });
});

export const listMyProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { owner: req.user.id };
  const [items, total] = await Promise.all([
    Product.find(filter).select("-bookingRevision").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, pagination: paginationMeta(page, limit, total) } });
});

export const getMyProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, owner: req.user.id }).select("-bookingRevision");
  if (!product) throw new ApiError(404, "Listing not found.");
  res.json({ success: true, data: { product } });
});
