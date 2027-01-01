import Booking from "../models/Booking.js";
import Dispute from "../models/Dispute.js";
import Notification from "../models/Notification.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";
import { escapeRegex } from "../utils/regex.js";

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
    const escaped = escapeRegex(req.query.search.trim().slice(0, 80));
    filter.$or = [{ name: new RegExp(escaped, "i") }, { email: new RegExp(escaped, "i") }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).select("-passwordHash").sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, pagination: paginationMeta(page, limit, total) } });
});

export const setUserStatus = asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id && req.body.isActive === false) {
    throw new ApiError(400, "Admins cannot deactivate their own account from the admin panel.");
  }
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
  const data = await listResource(Dispute, req, {
    path: "booking",
    select: "owner renter product bookingStatus",
    populate: { path: "product", select: "title city" },
  });
  res.json({ success: true, data });
});

export const updateDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id);
  if (!dispute) throw new ApiError(404, "Dispute not found.");
  const booking = await Booking.findById(dispute.booking).select("owner renter");
  if (!booking) throw new ApiError(409, "The booking for this dispute is no longer available.");

  const resolution = req.body.resolution?.trim();
  if (req.body.status === "resolved" && !resolution && !dispute.resolution) {
    throw new ApiError(400, "A resolution is required before closing a dispute.");
  }

  const previous = {
    status: dispute.status,
    adminResponse: dispute.adminResponse || "",
    resolution: dispute.resolution || "",
  };
  dispute.status = req.body.status;
  if (req.body.adminResponse !== undefined) dispute.adminResponse = req.body.adminResponse.trim() || undefined;
  if (req.body.resolution !== undefined) dispute.resolution = resolution || undefined;
  await dispute.save();
  const changed = previous.status !== dispute.status
    || previous.adminResponse !== (dispute.adminResponse || "")
    || previous.resolution !== (dispute.resolution || "");
  if (changed) {
    const statusLabel = dispute.status.replaceAll("_", " ");
    await Notification.create([
      {
        recipient: booking.owner,
        title: "Dispute updated",
        message: `A dispute related to your booking is now ${statusLabel}.`,
        type: "dispute",
        relatedId: dispute.id,
      },
      {
        recipient: booking.renter,
        title: "Dispute updated",
        message: `A dispute related to your booking is now ${statusLabel}.`,
        type: "dispute",
        relatedId: dispute.id,
      },
    ]);
  }
  await dispute.populate({
    path: "booking",
    select: "owner renter product bookingStatus",
    populate: { path: "product", select: "title city" },
  });

  res.json({ success: true, message: "Dispute updated.", data: { dispute } });
});
