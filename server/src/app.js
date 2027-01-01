import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import apiRoutes from "./routes/index.js";
import authRoutes from "./routes/authRoutes.js";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { createRequestOriginGuard } from "./middleware/requestOrigin.js";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", env.nodeEnv === "production" ? 1 : false);
app.use(helmet());
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(createRequestOriginGuard({ nodeEnv: env.nodeEnv, clientUrl: env.clientUrl }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));
app.use(cookieParser());
app.use("/api", rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => env.nodeEnv === "test",
}));
app.use("/api/auth", authRoutes);

app.get("/api/health", (req, res) => {
  res.json({ success: true, data: { status: "ok", timestamp: new Date().toISOString() } });
});
app.get("/", (req, res) => {
  res.json({
    success: true,
    data: {
      name: "RentLoop API",
      tagline: "Own Less. Experience More.",
      status: "running",
      baseUrl: "/api",
      healthUrl: "/api/health",
    },
  });
});
app.use("/api", apiRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
