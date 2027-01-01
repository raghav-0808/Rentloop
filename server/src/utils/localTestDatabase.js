const localHosts = new Set(["127.0.0.1", "localhost", "::1"]);

export function isLocalTestMongoUri(uri) {
  try {
    const parsed = new URL(uri);
    const host = parsed.hostname.replace(/^\[|\]$/g, "");
    const database = decodeURIComponent(parsed.pathname.split("/").filter(Boolean)[0] || "");
    return parsed.protocol === "mongodb:" && localHosts.has(host) && database === "rentloop_test";
  } catch {
    return false;
  }
}

export function assertLocalTestMongoUri(uri) {
  if (!isLocalTestMongoUri(uri)) {
    throw new Error("This operation requires a local MongoDB URI for the rentloop_test database.");
  }
}
