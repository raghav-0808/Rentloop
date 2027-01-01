import { createRequire } from "node:module";
import { assertLocalTestMongoUri } from "../server/src/utils/localTestDatabase.js";

const serverRequire = createRequire(new URL("../server/package.json", import.meta.url));
export const mongoose = serverRequire("mongoose");
export const testDatabaseUri = process.env.MONGODB_TEST_URI
  || "mongodb://127.0.0.1:27018/rentloop_test?replicaSet=rs0";

export function e2eEnvironment() {
  assertLocalTestMongoUri(testDatabaseUri);
  const jwtSecret = process.env.RENTLOOP_E2E_JWT_SECRET;
  if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("Playwright did not provide an ephemeral test JWT secret.");
  }
  return {
    ...process.env,
    MONGODB_URI: testDatabaseUri,
    MONGODB_TEST_URI: testDatabaseUri,
    JWT_SECRET: jwtSecret,
    CLIENT_URL: "http://127.0.0.1:5174",
    NODE_ENV: "test",
    CLOUDINARY_CLOUD_NAME: "",
    CLOUDINARY_API_KEY: "",
    CLOUDINARY_API_SECRET: "",
  };
}

export async function cleanE2EFixtures() {
  assertLocalTestMongoUri(testDatabaseUri);
  const [
    { default: User },
    { default: Product },
    { default: Booking },
    { default: Review },
    { default: Favourite },
    { default: Dispute },
    { default: Notification },
  ] = await Promise.all([
    import("../server/src/models/User.js"),
    import("../server/src/models/Product.js"),
    import("../server/src/models/Booking.js"),
    import("../server/src/models/Review.js"),
    import("../server/src/models/Favourite.js"),
    import("../server/src/models/Dispute.js"),
    import("../server/src/models/Notification.js"),
  ]);

  await mongoose.connect(testDatabaseUri);
  try {
    const e2eUsers = await User.find({ email: /^e2e-[^@]+@rentloop\.test$/ }).select("_id");
    const userIds = e2eUsers.map((user) => user._id);
    const e2eOwner = await User.findOne({ email: "owner@rentloop.test" }).select("_id");
    const e2eProducts = e2eOwner
      ? await Product.find({ owner: e2eOwner._id, title: /^E2E listing / }).select("_id")
      : [];
    const productIds = e2eProducts.map((product) => product._id);

    if (userIds.length || productIds.length) {
      await Booking.deleteMany({
        $or: [{ owner: { $in: userIds } }, { renter: { $in: userIds } }, { product: { $in: productIds } }],
      });
      await Promise.all([
        Product.deleteMany({ owner: { $in: userIds } }),
        Product.deleteMany({ _id: { $in: productIds } }),
        Review.deleteMany({ $or: [{ reviewer: { $in: userIds } }, { reviewee: { $in: userIds } }] }),
        Favourite.deleteMany({ user: { $in: userIds } }),
        Dispute.deleteMany({ raisedBy: { $in: userIds } }),
        Notification.deleteMany({ recipient: { $in: userIds } }),
      ]);
      await User.deleteMany({ _id: { $in: userIds } });
    }

    const renter = await User.findOne({ email: "renter@rentloop.test" }).select("_id");
    if (renter) {
      await Favourite.deleteMany({ user: renter._id });
      const camera = await Product.findOne({ title: "Mirrorless Camera Kit" }).select("_id");
      if (camera) {
        const cutoff = new Date();
        cutoff.setUTCHours(0, 0, 0, 0);
        cutoff.setUTCDate(cutoff.getUTCDate() + 20);
        const staleBookings = await Booking.find({
          product: camera._id,
          renter: renter._id,
          startDate: { $gte: cutoff },
        }).select("_id");
        const staleIds = staleBookings.map((booking) => booking._id);
        if (staleIds.length) {
          await Promise.all([
            Booking.deleteMany({ _id: { $in: staleIds } }),
            Notification.deleteMany({ relatedId: { $in: staleIds } }),
          ]);
        }
      }
    }
  } finally {
    await mongoose.disconnect();
  }
}
