import mongoose from "mongoose";

const disputeSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true, index: true },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: {
      type: String,
      enum: ["damage", "late_return", "item_not_as_described", "payment", "other"],
      required: true,
    },
    description: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
    evidenceImages: [{ type: String, trim: true, maxlength: 2048 }],
    status: {
      type: String,
      enum: ["open", "under_review", "resolved", "rejected"],
      default: "open",
      index: true,
    },
    adminResponse: { type: String, trim: true, maxlength: 3000 },
    resolution: { type: String, trim: true, maxlength: 3000 },
  },
  { timestamps: { createdAt: true, updatedAt: true }, versionKey: false },
);

export default mongoose.model("Dispute", disputeSchema);
