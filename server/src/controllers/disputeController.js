import Booking from "../models/Booking.js";
import Dispute from "../models/Dispute.js";
import Notification from "../models/Notification.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { getPagination, paginationMeta } from "../utils/pagination.js";

export function isDisputeParticipant(dispute, booking, userId) {
  return [dispute.raisedBy, booking.owner, booking.renter]
    .some((participantId) => String(participantId?._id ?? participantId) === String(userId));
}

export const createDispute = asyncHandler(async (req, res) => {
  const session = await Booking.startSession();
  let dispute;
  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(req.body.booking).session(session);
      if (!booking) throw new ApiError(404, "Booking not found.");
      if (![String(booking.owner), String(booking.renter)].includes(req.user.id)) {
        throw new ApiError(403, "Only booking participants can raise a dispute.");
      }
      if (["rejected", "cancelled"].includes(booking.bookingStatus)) {
        throw new ApiError(400, "This booking cannot be disputed.");
      }
      const existing = await Dispute.exists({ booking: booking.id, status: { $in: ["open", "under_review"] } }).session(session);
      if (existing) throw new ApiError(409, "An open dispute already exists for this booking.");
      [dispute] = await Dispute.create(
        [{
          booking: booking.id,
          raisedBy: req.user.id,
          reason: req.body.reason,
          description: req.body.description,
          evidenceImages: req.body.evidenceImages || [],
        }],
        { session },
      );
      booking.returnStatus = "disputed";
      await booking.save({ session });
      const recipient = String(booking.owner) === String(req.user.id) ? booking.renter : booking.owner;
      await Notification.create(
        [{
          recipient,
          title: "Dispute raised",
          message: "A participant has raised a dispute on one of your bookings.",
          type: "dispute",
          relatedId: dispute.id,
        }],
        { session },
      );
    });
  } finally {
    await session.endSession();
  }
  res.status(201).json({ success: true, message: "Dispute submitted.", data: { dispute } });
});

export const myDisputes = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query);
  const filter = { raisedBy: req.user.id };
  const [items, total] = await Promise.all([
    Dispute.find(filter).populate("booking", "product bookingStatus").sort({ createdAt: -1 }).skip(skip).limit(limit),
    Dispute.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, pagination: paginationMeta(page, limit, total) } });
});

export const getDispute = asyncHandler(async (req, res) => {
  const dispute = await Dispute.findById(req.params.id).populate({
    path: "booking",
    select: "owner renter product bookingStatus",
    populate: { path: "product", select: "title city" },
  });
  if (!dispute) throw new ApiError(404, "Dispute not found.");
  const booking = dispute.booking;
  if (!isDisputeParticipant(dispute, booking, req.user.id)) {
    throw new ApiError(403, "You cannot view this dispute.");
  }
  res.json({ success: true, data: { dispute } });
});
