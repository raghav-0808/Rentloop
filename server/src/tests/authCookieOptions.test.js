import test from "node:test";
import assert from "node:assert/strict";
import { createAuthCookieOptions } from "../utils/authCookieOptions.js";

test("production auth cookies support cross-site frontend and API origins", () => {
  const options = createAuthCookieOptions({ nodeEnv: "production" });

  assert.equal(options.httpOnly, true);
  assert.equal(options.secure, true);
  assert.equal(options.sameSite, "none");
});

test("development auth cookies remain usable without HTTPS", () => {
  const options = createAuthCookieOptions({ nodeEnv: "development" });

  assert.equal(options.secure, false);
  assert.equal(options.sameSite, "lax");
});

test("auth cookie domain is only set when configured", () => {
  const options = createAuthCookieOptions({
    nodeEnv: "production",
    cookieDomain: "rentloop.example",
  });

  assert.equal(options.domain, "rentloop.example");
});
