import mongoose from "mongoose";
import { BOOKING_STATUSES, PAYMENT_STATUSES, RETURN_STATUSES } from "../constants/index.js";

const bookingSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    renter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    totalDays: { type: Number, required: true, min: 1 },
    rentalAmount: { type: Number, required: true, min: 0 },
    securityDeposit: { type: Number, required: true, min: 0 },
    platformFee: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    bookingStatus: { type: String, enum: BOOKING_STATUSES, default: "pending", index: true },
    paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: "pending" },
    returnStatus: { type: String, enum: RETURN_STATUSES, default: "not_started" },
  },
  { timestamps: true, versionKey: false },
);

bookingSchema.index({ product: 1, bookingStatus: 1, startDate: 1, endDate: 1 });

export default mongoose.model("Booking", bookingSchema);
