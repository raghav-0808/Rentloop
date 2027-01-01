import { ApiError } from "../utils/ApiError.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

function getRequestOrigin(req) {
  const origin = req.get("origin");
  if (origin) return origin;

  const referer = req.get("referer");
  if (!referer) return null;

  try {
    return new URL(referer).origin;
  } catch {
    return null;
  }
}

export function createRequestOriginGuard({ nodeEnv, clientUrl }) {
  const trustedOrigin = new URL(clientUrl).origin;

  return function requestOriginGuard(req, res, next) {
    if (nodeEnv !== "production" || SAFE_METHODS.has(req.method)) return next();
    if (getRequestOrigin(req) !== trustedOrigin) {
      return next(new ApiError(403, "Request origin is not allowed."));
    }
    return next();
  };
}
