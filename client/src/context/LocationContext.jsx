import { createContext, useCallback, useContext, useMemo, useState } from "react";

const LocationContext = createContext(null);

export function LocationProvider({ children }) {
  const [selectedLocation, setLocation] = useState(null);

  const setSelectedLocation = useCallback((value) => {
    setLocation((current) => {
      const next = typeof value === "function" ? value(current) : value;
      return next?.city?.trim() ? { ...next, city: next.city.trim() } : null;
    });
  }, []);
  const clearSelectedLocation = useCallback(() => setLocation(null), []);
  const value = useMemo(() => ({
    selectedLocation,
    setSelectedLocation,
    clearSelectedLocation,
  }), [selectedLocation, setSelectedLocation, clearSelectedLocation]);

  return <LocationContext.Provider value={value}>{children}</LocationContext.Provider>;
}

export function useSelectedLocation() {
  const context = useContext(LocationContext);
  if (!context) throw new Error("useSelectedLocation must be used inside LocationProvider.");
  return context;
}
