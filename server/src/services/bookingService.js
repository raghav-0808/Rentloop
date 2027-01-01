import Booking from "../models/Booking.js";
import Product from "../models/Product.js";
import Notification from "../models/Notification.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { parseUtcDate, rentalDays } from "../utils/date.js";
import { PUBLIC_PRODUCT_STATUSES } from "../constants/index.js";

const blockingStatuses = ["confirmed", "active"];

const BOOKING_TRANSITIONS = Object.freeze({
  pending: { owner: ["confirmed", "rejected"], renter: ["cancelled"] },
  confirmed: { owner: ["active"], renter: ["cancelled"] },
  active: { owner: [], renter: [] },
});

export function isBookingParticipant(booking, userId) {
  return [booking.owner, booking.renter]
    .some((participantId) => String(participantId?._id ?? participantId) === String(userId));
}

export function getAllowedBookingTransitions(booking, userId) {
  const isOwner = String(booking.owner?._id ?? booking.owner) === String(userId);
  const isRenter = String(booking.renter?._id ?? booking.renter) === String(userId);
  const rules = BOOKING_TRANSITIONS[booking.bookingStatus];
  if (!rules) return [];
  return [
    ...(isOwner ? rules.owner : []),
    ...(isRenter ? rules.renter : []),
  ];
}

export function getAllowedReturnTransitions(booking, userId) {
  if (booking.bookingStatus !== "active") return [];
  const isOwner = String(booking.owner?._id ?? booking.owner) === String(userId);
  const isRenter = String(booking.renter?._id ?? booking.renter) === String(userId);
  const returnStatus = booking.returnStatus || "not_started";
  if (isRenter && returnStatus === "not_started") return ["return_requested"];
  if (isOwner && returnStatus === "return_requested") return ["returned"];
  return [];
}

function money(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateBookingAmounts(dailyPrice, deposit, totalDays, feeRate) {
  const rentalAmount = money(dailyPrice * totalDays);
  const securityDeposit = money(deposit || 0);
  const platformFee = money(rentalAmount * feeRate);
  return {
    rentalAmount,
    securityDeposit,
    platformFee,
    totalAmount: money(rentalAmount + securityDeposit + platformFee),
  };
}

export async function createBooking({ productId, renterId, start, end }) {
  const startDate = parseUtcDate(start);
  const endDate = parseUtcDate(end);
  if (!startDate || !endDate || endDate <= startDate) {
    throw new ApiError(400, "Provide a valid date range; the end date must be after the start date.");
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (startDate < today) throw new ApiError(400, "Booking start date cannot be in the past.");

  const session = await Booking.startSession();
  let created;
  try {
    await session.withTransaction(async () => {
      const product = await Product.findOneAndUpdate(
        { _id: productId, status: { $in: PUBLIC_PRODUCT_STATUSES }, isAvailable: true },
        { $inc: { bookingRevision: 1 } },
        { returnDocument: "after", session },
      ).select("+bookingRevision");
      if (!product) {
        if (!(await Product.exists({ _id: productId }).session(session))) {
          throw new ApiError(404, "Product not found.");
        }
        throw new ApiError(409, "Product is no longer available.");
      }
      if (String(product.owner) === String(renterId)) {
        throw new ApiError(400, "You cannot book your own listing.");
      }

      const conflict = await Booking.exists({
        product: product.id,
        bookingStatus: { $in: blockingStatuses },
        startDate: { $lt: endDate },
        endDate: { $gt: startDate },
      }).session(session);
      if (conflict) throw new ApiError(409, "The listing is already booked for those dates.");

      const totalDays = rentalDays(startDate, endDate);
      const amounts = calculateBookingAmounts(product.dailyPrice, product.securityDeposit, totalDays, env.platformFeeRate);
      [created] = await Booking.create(
        [{
          product: product.id,
          owner: product.owner,
          renter: renterId,
          startDate,
          endDate,
          totalDays,
          ...amounts,
        }],
        { session },
      );
      await Notification.create(
        [{
          recipient: product.owner,
          title: "New rental request",
          message: "A renter has requested one of your listings.",
          type: "booking",
          relatedId: created.id,
        }],
        { session },
      );
    }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
  } finally {
    await session.endSession();
  }
  return created;
}

export async function updateBookingStatus({ bookingId, user, status }) {
  const session = await Booking.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(bookingId).session(session);
      if (!booking) throw new ApiError(404, "Booking not found.");

      const allowed = getAllowedBookingTransitions(booking, user.id);
      if (!allowed.includes(status)) throw new ApiError(403, "This booking status change is not allowed.");

      if (status === "confirmed") {
        const product = await Product.findOneAndUpdate(
          { _id: booking.product, status: { $in: PUBLIC_PRODUCT_STATUSES }, isAvailable: true },
          { $inc: { bookingRevision: 1 } },
          { session },
        );
        if (!product) throw new ApiError(409, "The listing is no longer available for booking.");
        const conflict = await Booking.exists({
          _id: { $ne: booking.id },
          product: booking.product,
          bookingStatus: { $in: blockingStatuses },
          startDate: { $lt: booking.endDate },
          endDate: { $gt: booking.startDate },
        }).session(session);
        if (conflict) throw new ApiError(409, "Another confirmed booking overlaps these dates.");
      }
      if (status === "active" && booking.startDate > new Date()) {
        throw new ApiError(400, "A booking cannot become active before its start date.");
      }
      if (status === "confirmed") {
        const today = new Date();
        today.setUTCHours(0, 0, 0, 0);
        if (booking.startDate < today) {
          throw new ApiError(400, "A booking with a past start date cannot be confirmed.");
        }
      }
      booking.bookingStatus = status;
      await booking.save({ session });
      const recipient = String(booking.owner) === String(user.id) ? booking.renter : booking.owner;
      await Notification.create(
        [{
          recipient,
          title: "Booking updated",
          message: `The booking status is now ${booking.bookingStatus}.`,
          type: "booking",
          relatedId: booking.id,
        }],
        { session },
      );
      updated = booking;
    }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
  } finally {
    await session.endSession();
  }
  return updated;
}

export async function updateBookingReturnStatus({ bookingId, user, status }) {
  const session = await Booking.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(bookingId).session(session);
      if (!booking) throw new ApiError(404, "Booking not found.");

      const allowed = getAllowedReturnTransitions(booking, user.id);
      if (!allowed.includes(status)) throw new ApiError(403, "This return status change is not allowed.");

      booking.returnStatus = status;
      if (status === "returned") booking.bookingStatus = "completed";
      await booking.save({ session });

      const recipient = status === "return_requested" ? booking.owner : booking.renter;
      await Notification.create(
        [{
          recipient,
          title: status === "return_requested" ? "Return requested" : "Return confirmed",
          message: status === "return_requested"
            ? "The renter has requested to return the item."
            : "The owner has confirmed the returned item.",
          type: "booking",
          relatedId: booking.id,
        }],
        { session },
      );
      updated = booking;
    }, { readConcern: { level: "snapshot" }, writeConcern: { w: "majority" } });
  } finally {
    await session.endSession();
  }
  return updated;
}
