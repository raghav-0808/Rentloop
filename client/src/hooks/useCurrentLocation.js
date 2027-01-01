import { useCallback, useState } from "react";
import { detectCurrentLocation } from "../services/location.js";

export function useCurrentLocation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const detect = useCallback(async () => {
    if (loading) return null;
    setLoading(true);
    setError("");
    try {
      return await detectCurrentLocation();
    } catch (requestError) {
      setError(requestError.message || "Could not detect your location. Enter it manually.");
      return null;
    } finally {
      setLoading(false);
    }
  }, [loading]);

  const clearError = useCallback(() => setError(""), []);
  return { detect, loading, error, clearError };
}
