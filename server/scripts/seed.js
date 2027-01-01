import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { env } from "../src/config/env.js";
import Booking from "../src/models/Booking.js";
import Dispute from "../src/models/Dispute.js";
import Notification from "../src/models/Notification.js";
import Product from "../src/models/Product.js";
import Review from "../src/models/Review.js";
import User from "../src/models/User.js";
import { calculateBookingAmounts } from "../src/services/bookingService.js";
import { assertLocalTestMongoUri } from "../src/utils/localTestDatabase.js";
import { rentalDays } from "../src/utils/date.js";

const localPassword = process.env.RENTLOOP_SEED_PASSWORD || "RentLoopLocal!2026";
const productsToSeed = [
  {
    key: "camera",
    title: "Mirrorless Camera Kit",
    description: "A lightweight camera kit for travel, portraits, and everyday creative projects.",
    category: "Cameras and photography",
    brand: "Sony",
    condition: "good",
    images: ["https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=85"],
    city: "Bengaluru",
    dailyPrice: 1800,
    weeklyPrice: 10500,
    securityDeposit: 5000,
    specifications: { model: "Alpha series", accessories: "Lens, battery, carry case" },
    status: "approved",
  },
  {
    key: "bicycle",
    title: "City Commuter Bicycle",
    description: "Comfortable geared bicycle, tuned regularly and ideal for exploring the city.",
    category: "Bicycles",
    brand: "Trek",
    condition: "like_new",
    images: ["https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=1200&q=85"],
    city: "Bengaluru",
    dailyPrice: 450,
    weeklyPrice: 2500,
    securityDeposit: 2000,
    specifications: { frame: "Aluminium", gears: "21 speed" },
    status: "approved",
  },
  {
    key: "drill",
    title: "Cordless Drill Set",
    description: "Cordless drill with a full bit set for household repairs and weekend projects.",
    category: "Tools and machinery",
    brand: "Bosch",
    condition: "good",
    images: ["https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=1200&q=85"],
    city: "Bengaluru",
    dailyPrice: 350,
    weeklyPrice: 1900,
    securityDeposit: 1000,
    specifications: { power: "18V", includes: "Battery, charger, drill bits" },
    status: "approved",
  },
  {
    key: "tent",
    title: "Two-Person Camping Tent",
    description: "Weather-resistant tent with a groundsheet for weekend trips and local camping.",
    category: "Travel equipment",
    brand: "Quechua",
    condition: "like_new",
    images: ["https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1200&q=85"],
    city: "Bengaluru",
    dailyPrice: 600,
    weeklyPrice: 3500,
    securityDeposit: 1500,
    specifications: { capacity: "2 people", included: "Tent, poles, groundsheet" },
    status: "approved",
  },
  {
    key: "keyboard",
    title: "Digital Music Keyboard",
    description: "A compact digital keyboard with a stand for practice and small performances.",
    category: "Musical instruments",
    brand: "Yamaha",
    condition: "good",
    images: ["https://images.unsplash.com/photo-1520523839897-bd0b52f945a0?auto=format&fit=crop&w=1200&q=85"],
    city: "Bengaluru",
    dailyPrice: 800,
    weeklyPrice: 4700,
    securityDeposit: 2500,
    specifications: { keys: "61", included: "Power adapter, stand" },
    status: "approved",
  },
  {
    key: "projector",
    title: "Portable HD Projector",
    description: "Portable HD projector suitable for movie nights, presentations, and small events.",
    category: "Electronics",
    brand: "Epson",
    condition: "good",
    images: ["https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=85"],
    city: "Bengaluru",
    dailyPrice: 700,
    weeklyPrice: 4000,
    securityDeposit: 3000,
    specifications: { resolution: "1080p", included: "Power cable, HDMI cable" },
    status: "pending",
  },
];

function utcDay(offset) {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + offset);
  return date;
}

async function upsertUser({ name, email, role, passwordHash }) {
  let user = await User.findOne({ email });
  if (user && user.role !== role) {
    throw new Error(`Seed account ${email} already exists with a different role.`);
  }
  if (!user) user = new User({ email, role });
  user.name = name;
  user.passwordHash = passwordHash;
  user.city = "Bengaluru";
  user.state = "Karnataka";
  user.isActive = true;
  await user.save();
  return user;
}

async function upsertProduct(owner, seed) {
  return Product.findOneAndUpdate(
    { owner: owner._id, title: seed.title },
    {
      $set: {
        owner: owner._id,
        title: seed.title,
        description: seed.description,
        category: seed.category,
        brand: seed.brand,
        condition: seed.condition,
        images: seed.images,
        city: seed.city,
        dailyPrice: seed.dailyPrice,
        weeklyPrice: seed.weeklyPrice,
        securityDeposit: seed.securityDeposit,
        specifications: seed.specifications,
        status: seed.status,
        isAvailable: seed.status === "approved",
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  );
}

async function upsertBooking({ owner, renter, product, startOffset, days, bookingStatus, returnStatus }) {
  const startDate = utcDay(startOffset);
  const endDate = utcDay(startOffset + days);
  const amounts = calculateBookingAmounts(product.dailyPrice, product.securityDeposit, rentalDays(startDate, endDate), env.platformFeeRate);
  return Booking.findOneAndUpdate(
    { product: product._id, renter: renter._id, startDate },
    {
      $set: {
        product: product._id,
        owner: owner._id,
        renter: renter._id,
        startDate,
        endDate,
        totalDays: rentalDays(startDate, endDate),
        ...amounts,
        bookingStatus,
        paymentStatus: bookingStatus === "completed" ? "paid" : "pending",
        returnStatus,
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  );
}

async function upsertNotification({ recipient, title, message, type, relatedId }) {
  await Notification.updateOne(
    { recipient, title, relatedId },
    { $set: { message, type, isRead: false } },
    { upsert: true },
  );
}

try {
  if (env.nodeEnv === "production") {
    throw new Error("The local seed script cannot run when NODE_ENV is production.");
  }
  assertLocalTestMongoUri(env.mongoTestUri);
  await connectDatabase(env.mongoTestUri);

  const passwordHash = await bcrypt.hash(localPassword, 12);
  const [renter, owner, admin] = await Promise.all([
    upsertUser({ name: "Local Test Renter", email: "renter@rentloop.test", role: "renter", passwordHash }),
    upsertUser({ name: "Local Test Owner", email: "owner@rentloop.test", role: "owner", passwordHash }),
    upsertUser({ name: "Local Test Admin", email: "admin@rentloop.test", role: "admin", passwordHash }),
  ]);

  const products = Object.fromEntries(await Promise.all(
    productsToSeed.map(async (seed) => [seed.key, await upsertProduct(owner, seed)]),
  ));

  const bookings = {
    pending: await upsertBooking({ owner, renter, product: products.camera, startOffset: 8, days: 2, bookingStatus: "pending", returnStatus: "not_started" }),
    confirmed: await upsertBooking({ owner, renter, product: products.bicycle, startOffset: 15, days: 3, bookingStatus: "confirmed", returnStatus: "not_started" }),
    active: await upsertBooking({ owner, renter, product: products.drill, startOffset: -1, days: 4, bookingStatus: "active", returnStatus: "not_started" }),
    completedEligible: await upsertBooking({ owner, renter, product: products.tent, startOffset: -12, days: 2, bookingStatus: "completed", returnStatus: "returned" }),
    completedReviewed: await upsertBooking({ owner, renter, product: products.keyboard, startOffset: -20, days: 3, bookingStatus: "completed", returnStatus: "returned" }),
    activeDisputed: await upsertBooking({ owner, renter, product: products.camera, startOffset: -5, days: 2, bookingStatus: "active", returnStatus: "disputed" }),
  };

  await Review.updateOne(
    { booking: bookings.completedReviewed._id, reviewer: renter._id },
    {
      $setOnInsert: {
        booking: bookings.completedReviewed._id,
        reviewer: renter._id,
        reviewee: owner._id,
        product: products.keyboard._id,
        rating: 5,
        comment: "A smooth local test rental.",
      },
    },
    { upsert: true },
  );
  await Review.deleteOne({ booking: bookings.completedEligible._id, reviewer: renter._id });

  const dispute = await Dispute.findOneAndUpdate(
    { booking: bookings.activeDisputed._id, raisedBy: renter._id },
    {
      $set: {
        booking: bookings.activeDisputed._id,
        raisedBy: renter._id,
        reason: "item_not_as_described",
        description: "The seeded item details need an admin review.",
        status: "under_review",
        adminResponse: "This local example is queued for review.",
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true, setDefaultsOnInsert: true },
  );

  await Promise.all([
    upsertNotification({ recipient: renter._id, title: "Rental request confirmed", message: "A seeded booking is ready for local lifecycle testing.", type: "booking", relatedId: bookings.confirmed._id }),
    upsertNotification({ recipient: owner._id, title: "New rental request", message: "A local test renter requested a listing.", type: "booking", relatedId: bookings.pending._id }),
    upsertNotification({ recipient: renter._id, title: "Dispute under review", message: "A local test dispute is available to inspect.", type: "dispute", relatedId: dispute._id }),
    upsertNotification({ recipient: admin._id, title: "Local moderation queue", message: "A pending test listing is available for moderation.", type: "system", relatedId: products.projector._id }),
  ]);

  console.info("Seeded local test accounts, six products, lifecycle bookings, a review, a dispute, and notifications.");
  console.info("Use only with the documented local test credentials and the rentloop_test database.");
} catch (error) {
  console.error("Local test seed failed:", error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
