import mongoose from "mongoose";
import { PRODUCT_STATUSES } from "../constants/index.js";

const productSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 3, maxlength: 120 },
    description: { type: String, required: true, trim: true, minlength: 20, maxlength: 5000 },
    category: { type: String, required: true, trim: true, maxlength: 80, index: true },
    brand: { type: String, trim: true, maxlength: 80 },
    condition: {
      type: String,
      enum: ["new", "like_new", "good", "fair"],
      required: true,
    },
    images: [{ type: String, trim: true, maxlength: 2048 }],
    imageAssets: {
      type: [{
        url: { type: String, required: true, trim: true, maxlength: 2048 },
        publicId: { type: String, required: true, trim: true, maxlength: 255 },
      }],
      default: [],
      select: false,
    },
    city: { type: String, required: true, trim: true, maxlength: 100, index: true },
    state: { type: String, trim: true, maxlength: 100 },
    country: { type: String, trim: true, maxlength: 100 },
    latitude: { type: Number, min: -90, max: 90, select: false },
    longitude: { type: Number, min: -180, max: 180, select: false },
    address: { type: String, trim: true, maxlength: 200 },
    dailyPrice: { type: Number, required: true, min: 1, max: 1_000_000 },
    weeklyPrice: { type: Number, min: 1, max: 5_000_000 },
    securityDeposit: { type: Number, default: 0, min: 0, max: 10_000_000 },
    isAvailable: { type: Boolean, default: true, index: true },
    status: { type: String, enum: PRODUCT_STATUSES, default: "approved", index: true },
    specifications: { type: Map, of: String, default: () => new Map() },
    bookingRevision: { type: Number, default: 0, select: false },
  },
  { timestamps: true, versionKey: false },
);

productSchema.index({ status: 1, isAvailable: 1, city: 1, category: 1 });
productSchema.index({ title: "text", description: "text", brand: "text" });

export default mongoose.model("Product", productSchema);
