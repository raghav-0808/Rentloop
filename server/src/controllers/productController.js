import Booking from "../models/Booking.js";
import Product from "../models/Product.js";
import Review from "../models/Review.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/regex.js";

const editableFields = ["title", "description", "category", "brand", "condition", "images", "city", "address", "dailyPrice", "weeklyPrice", "securityDeposit", "specifications"];

export const listProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { status: "approved", isAvailable: true };
  for (const key of ["city", "category"]) {
    if (typeof req.query[key] === "string" && req.query[key].trim()) {
      filter[key] = new RegExp(`^${escapeRegex(req.query[key].trim())}$`, "i");
    }
  }
  if (typeof req.query.condition === "string" && req.query.condition.trim()) {
    filter.condition = req.query.condition.trim();
  }
  if (req.query.minPrice !== undefined) filter.dailyPrice = { ...filter.dailyPrice, $gte: Number(req.query.minPrice) };
  if (req.query.maxPrice !== undefined) filter.dailyPrice = { ...filter.dailyPrice, $lte: Number(req.query.maxPrice) };
  if (req.query.search) filter.$text = { $search: String(req.query.search).slice(0, 100) };
  const sortOptions = {
    newest: { createdAt: -1 },
    price_asc: { dailyPrice: 1, createdAt: -1 },
    price_desc: { dailyPrice: -1, createdAt: -1 },
  };
  const itemsQuery = req.query.sort === "popular"
    ? Product.aggregate([
      { $match: filter },
      {
        $lookup: {
          from: Review.collection.name,
          let: { productId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$product", "$$productId"] } } },
            { $count: "count" },
          ],
          as: "reviewCounts",
        },
      },
      { $addFields: { popularity: { $ifNull: [{ $arrayElemAt: ["$reviewCounts.count", 0] }, 0] } } },
      { $sort: { popularity: -1, createdAt: -1, _id: 1 } },
      { $skip: skip },
      { $limit: limit },
      {
        $lookup: {
          from: User.collection.name,
          localField: "owner",
          foreignField: "_id",
          pipeline: [{ $project: { name: 1, avatar: 1, city: 1 } }],
          as: "owner",
        },
      },
      { $unwind: "$owner" },
      { $project: { bookingRevision: 0, reviewCounts: 0, popularity: 0 } },
    ])
    : Product.find(filter)
      .select("-bookingRevision")
      .populate("owner", "name avatar city")
      .sort(sortOptions[req.query.sort || "newest"])
      .skip(skip)
      .limit(limit);
  const [items, total] = await Promise.all([
    itemsQuery,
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
