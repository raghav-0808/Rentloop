import mongoose from "mongoose";

const favouriteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

favouriteSchema.index({ user: 1, product: 1 }, { unique: true });

export default mongoose.model("Favourite", favouriteSchema);
