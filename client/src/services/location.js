import api from "./api.js";

const geolocationOptions = {
  enableHighAccuracy: false,
  timeout: 12_000,
  maximumAge: 5 * 60 * 1000,
};

export function getCurrentCoordinates(geolocation = globalThis.navigator?.geolocation) {
  if (!geolocation?.getCurrentPosition) {
    return Promise.reject(new Error("This browser does not support location. Enter your city manually."));
  }

  return new Promise((resolve, reject) => {
    geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      (error) => {
        const messages = {
          1: "Location permission was denied. Enter your city manually or allow access in browser settings.",
          2: "Your location is unavailable right now. Try again or enter your city manually.",
          3: "Location detection timed out. Try again or enter your city manually.",
        };
        reject(new Error(messages[error.code] || "Could not detect your location. Enter your city manually."));
      },
      geolocationOptions,
    );
  });
}

export async function detectCurrentLocation(geolocation) {
  const coordinates = await getCurrentCoordinates(geolocation);
  try {
    const { data } = await api.get("/locations/reverse", { params: coordinates });
    return data.data.location;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Could not identify your city. Enter it manually.");
  }
}

export function formatLocation(location) {
  return [location?.city, location?.state, location?.country].filter(Boolean).join(", ");
}
