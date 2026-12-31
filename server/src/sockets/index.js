import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/env.js";

export function attachSockets(httpServer) {
  const io = new Server(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  io.use(async (socket, next) => {
    let payload;
    try {
      const token = socket.handshake.headers.cookie
        ?.split(";")
        .map((part) => part.trim())
        .find((part) => part.startsWith("rentloop_token="))
        ?.slice("rentloop_token=".length);
      if (!token) return next(new Error("Authentication required."));
      payload = jwt.verify(decodeURIComponent(token), env.jwtSecret, { algorithms: ["HS256"] });
    } catch {
      return next(new Error("Invalid authentication."));
    }
    const user = await User.findById(payload.sub).select("_id isActive");
    if (!user?.isActive) return next(new Error("Account unavailable."));
    socket.data.userId = String(user.id);
    return next();
  });

  io.on("connection", (socket) => {
    socket.join(`user:${socket.data.userId}`);
  });
  return io;
}
