import Booking from "../models/Booking.js";
import { createBooking, isBookingParticipant, updateBookingReturnStatus, updateBookingStatus } from "../services/bookingService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

export const create = asyncHandler(async (req, res) => {
  const booking = await createBooking({
    productId: req.body.product,
    renterId: req.user.id,
    start: req.body.startDate,
    end: req.body.endDate,
  });
  res.status(201).json({ success: true, message: "Booking request created.", data: { booking } });
});

export const myRentals = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { renter: req.user.id };
  if (req.query.status) filter.bookingStatus = req.query.status;
  const [items, total] = await Promise.all([
    Booking.find(filter).populate("product", "title images city").populate("owner", "name avatar").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, pagination: paginationMeta(page, limit, total) } });
});

export const myRequests = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { owner: req.user.id };
  if (req.query.status) filter.bookingStatus = req.query.status;
  const [items, total] = await Promise.all([
    Booking.find(filter).populate("product", "title images city").populate("renter", "name avatar").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Booking.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, pagination: paginationMeta(page, limit, total) } });
});

export const getOne = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("product", "title images city").populate("owner", "name avatar").populate("renter", "name avatar");
  if (!booking) throw new ApiError(404, "Booking not found.");
  if (!isBookingParticipant(booking, req.user.id)) throw new ApiError(403, "You cannot view this booking.");
  res.json({ success: true, data: { booking } });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const booking = await updateBookingStatus({ bookingId: req.params.id, user: req.user, status: req.body.bookingStatus });
  res.json({ success: true, message: "Booking status updated.", data: { booking } });
});

export const updateReturnStatus = asyncHandler(async (req, res) => {
  const booking = await updateBookingReturnStatus({ bookingId: req.params.id, user: req.user, status: req.body.returnStatus });
  res.json({ success: true, message: "Return status updated.", data: { booking } });
});
