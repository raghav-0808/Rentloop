import { env } from "../config/env.js";

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const isJwtError = error.name === "JsonWebTokenError" || error.name === "TokenExpiredError";
  const statusCode = error.statusCode || error.status || (
    isJwtError ? 401
      : error.name === "MulterError"
        ? error.code === "LIMIT_FILE_SIZE" ? 413 : 400
        : error.code === 11000 ? 409
          : error.name === "ValidationError" || error.name === "CastError" ? 400 : 500
  );
  const message = isJwtError
    ? "Your session is invalid or expired."
    : error.code === 11000
      ? "A record with that value already exists."
      : error.name === "CastError"
        ? "The requested resource identifier is invalid."
        : error.type === "entity.parse.failed"
          ? "Request body contains invalid JSON."
          : error.message || "Internal server error.";

  const validationDetails = !error.details && error.name === "ValidationError" && error.errors
    ? Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }))
    : undefined;
  const details = error.details || validationDetails;

  if (statusCode >= 500) console.error(error);

  res.status(statusCode).json({
    success: false,
    message: env.nodeEnv === "production" && statusCode >= 500 ? "Internal server error." : message,
    ...(details?.length ? { errors: details } : {}),
  });
}
