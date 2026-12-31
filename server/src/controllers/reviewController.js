import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

export const createReview = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.body.booking);
  if (!booking) throw new ApiError(404, "Booking not found.");
  if (booking.bookingStatus !== "completed") throw new ApiError(400, "Only completed bookings can be reviewed.");
  const isRenter = String(booking.renter) === req.user.id;
  const isOwner = String(booking.owner) === req.user.id;
  if (!isRenter && !isOwner) throw new ApiError(403, "Only booking participants can leave a review.");
  const reviewee = isRenter ? booking.owner : booking.renter;
  const review = await Review.create({
    booking: booking.id,
    reviewer: req.user.id,
    reviewee,
    product: booking.product,
    rating: req.body.rating,
    comment: req.body.comment,
  });
  res.status(201).json({ success: true, message: "Review submitted.", data: { review } });
});

export const productReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  if (!(await Product.exists({ _id: req.params.productId }))) throw new ApiError(404, "Product not found.");
  const filter = { product: req.params.productId };
  const [items, total, stats] = await Promise.all([
    Review.find(filter).populate("reviewer", "name avatar").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Review.countDocuments(filter),
    Review.aggregate([
      { $match: { product: new mongoose.Types.ObjectId(req.params.productId) } },
      { $group: { _id: null, averageRating: { $avg: "$rating" }, totalReviews: { $sum: 1 } } },
    ]),
  ]);
  const summary = stats[0]
    ? { averageRating: Math.round(stats[0].averageRating * 10) / 10, totalReviews: stats[0].totalReviews }
    : { averageRating: 0, totalReviews: 0 };
  res.json({ success: true, data: { items, summary, pagination: paginationMeta(page, limit, total) } });
});
