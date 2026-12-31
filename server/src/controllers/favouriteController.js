import Favourite from "../models/Favourite.js";
import Product from "../models/Product.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

export const addFavourite = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.productId, status: "approved" });
  if (!product) throw new ApiError(404, "Product not found.");
  await Favourite.updateOne(
    { user: req.user.id, product: product.id },
    { $setOnInsert: { user: req.user.id, product: product.id } },
    { upsert: true },
  );
  res.status(200).json({ success: true, message: "Product added to favourites." });
});

export const removeFavourite = asyncHandler(async (req, res) => {
  await Favourite.deleteOne({ user: req.user.id, product: req.params.productId });
  res.json({ success: true, message: "Product removed from favourites." });
});

export const listFavourites = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { user: req.user.id };
  const [items, total] = await Promise.all([
    Favourite.find(filter)
      .populate({ path: "product", match: { status: "approved", isAvailable: true }, select: "title images city dailyPrice" })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Favourite.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: {
      items: items.filter((item) => item.product),
      pagination: paginationMeta(page, limit, total),
    },
  });
});
