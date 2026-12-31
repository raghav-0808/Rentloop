import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import User from "../src/models/User.js";
import Product from "../src/models/Product.js";

const demoProducts = [
  {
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
  },
  {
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
  },
  {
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
  },
];

try {
  if (process.env.NODE_ENV === "production") {
    throw new Error("The demo seed script cannot run when NODE_ENV is production.");
  }
  await connectDatabase();
  const passwordHash = await bcrypt.hash("RentLoopDemo!2026", 12);
  const owner = await User.findOneAndUpdate(
    { email: "owner@rentloop.demo" },
    { $setOnInsert: { name: "RentLoop Demo Owner", email: "owner@rentloop.demo", passwordHash, role: "owner", city: "Bengaluru", state: "Karnataka" } },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
  );

  for (const product of demoProducts) {
    await Product.updateOne(
      { owner: owner.id, title: product.title },
      { $setOnInsert: { ...product, owner: owner.id, status: "approved", isAvailable: true } },
      { upsert: true },
    );
  }
  console.info("Seeded the demo owner and three sample listings.");
} catch (error) {
  console.error("Database seed failed:", error);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
