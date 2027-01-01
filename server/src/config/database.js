import mongoose from "mongoose";
import { env } from "./env.js";

mongoose.connection.on("error", (error) => {
  console.error("MongoDB connection error.", {
    name: typeof error?.name === "string" ? error.name : "MongoError",
    code: Number.isInteger(error?.code) ? error.code : undefined,
  });
});

export async function connectDatabase(uri = env.mongoUri) {
  if (typeof uri !== "string" || !uri) {
    throw new Error("A MongoDB connection URI is required.");
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}
