import { ApiError } from "../utils/ApiError.js";

const nominatimUrl = "https://nominatim.openstreetmap.org/reverse";
const cacheTtlMs = 24 * 60 * 60 * 1000;
const maxCacheEntries = 500;

export function createReverseGeocoder({
  fetchImpl = globalThis.fetch,
  userAgent = "RentLoop/1.0",
  contactEmail = "",
  minIntervalMs = 1000,
  now = Date.now,
  wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
} = {}) {
  const cache = new Map();
  const inFlight = new Map();
  let requestQueue = Promise.resolve();
  let nextRequestAt = 0;

  async function fetchLocation(latitude, longitude) {
    const url = new URL(nominatimUrl);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));
    if (contactEmail) url.searchParams.set("email", contactEmail);

    const task = requestQueue.then(async () => {
      const delay = Math.max(0, nextRequestAt - now());
      if (delay) await wait(delay);
      nextRequestAt = now() + minIntervalMs;

      const response = await fetchImpl(url, {
        headers: {
          "Accept-Language": "en",
          "User-Agent": userAgent,
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new ApiError(502, "Location lookup is temporarily unavailable.");

      const result = await response.json();
      const address = result?.address || {};
      const city = address.city || address.town || address.village || address.municipality || address.hamlet;
      if (!city) throw new ApiError(422, "No city could be found for this location.");

      return {
        city: String(city).trim(),
        state: String(address.state || address.state_district || "").trim(),
        country: String(address.country || "").trim(),
        latitude,
        longitude,
      };
    });
    requestQueue = task.then(() => undefined, () => undefined);

    try {
      return await task;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(502, "Location lookup is temporarily unavailable.");
    }
  }

  return async function reverseGeocode(latitude, longitude) {
    const key = `${Number(latitude).toFixed(4)},${Number(longitude).toFixed(4)}`;
    const cached = cache.get(key);
    if (cached && cached.expiresAt > now()) return cached.location;
    if (cached) cache.delete(key);
    if (inFlight.has(key)) return inFlight.get(key);

    const request = fetchLocation(Number(latitude), Number(longitude));
    inFlight.set(key, request);
    try {
      const location = await request;
      if (cache.size >= maxCacheEntries) cache.delete(cache.keys().next().value);
      cache.set(key, { location, expiresAt: now() + cacheTtlMs });
      return location;
    } finally {
      inFlight.delete(key);
    }
  };
}

const reverseGeocode = createReverseGeocoder({
  userAgent: process.env.NOMINATIM_CONTACT_EMAIL
    ? `RentLoop/1.0 (${process.env.NOMINATIM_CONTACT_EMAIL})`
    : "RentLoop/1.0",
  contactEmail: process.env.NOMINATIM_CONTACT_EMAIL || "",
});

export default reverseGeocode;
