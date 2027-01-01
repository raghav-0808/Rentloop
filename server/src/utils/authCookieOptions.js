export function createAuthCookieOptions({ nodeEnv, cookieDomain }) {
  return {
    httpOnly: true,
    secure: nodeEnv === "production",
    sameSite: nodeEnv === "production" ? "none" : "lax",
    path: "/",
    ...(cookieDomain ? { domain: cookieDomain } : {}),
  };
}
