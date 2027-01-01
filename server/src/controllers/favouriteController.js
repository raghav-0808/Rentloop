import Favourite from "../models/Favourite.js";
import Product from "../models/Product.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { PUBLIC_PRODUCT_STATUSES } from "../constants/index.js";

export const addFavourite = asyncHandler(async (req, res) => {
  const product = await Product.findOne({
    _id: req.params.productId,
    status: { $in: PUBLIC_PRODUCT_STATUSES },
  });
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
  const [result] = await Favourite.aggregate([
    { $match: { user: req.user._id } },
    {
      $lookup: {
        from: Product.collection.name,
        let: { productId: "$product" },
        pipeline: [
          { $match: { $expr: { $eq: ["$_id", "$$productId"] } } },
          { $match: { status: { $in: PUBLIC_PRODUCT_STATUSES }, isAvailable: true } },
          {
            $project: {
              title: 1,
              images: 1,
              city: 1,
              dailyPrice: 1,
              category: 1,
              condition: 1,
              status: 1,
              isAvailable: 1,
              securityDeposit: 1,
            },
          },
        ],
        as: "product",
      },
    },
    { $unwind: "$product" },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $facet: {
        items: [{ $skip: skip }, { $limit: limit }],
        metadata: [{ $count: "total" }],
      },
    },
  ]);
  const items = result?.items || [];
  const total = result?.metadata?.[0]?.total || 0;
  res.json({
    success: true,
    data: {
      items,
      pagination: paginationMeta(page, limit, total),
    },
  });
});
