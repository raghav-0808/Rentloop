import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import api from "../services/api.js";

const FavouritesContext = createContext(null);

export function FavouritesProvider({ children }) {
  const { user } = useAuth();
  const [ids, setIds] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setIds([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get("/favourites", { params: { limit: 100 } });
      setIds(data.data.items.map((item) => item.product?._id).filter(Boolean));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    if (!user) {
      setIds([]);
      return undefined;
    }
    setLoading(true);
    api.get("/favourites", { params: { limit: 100 } })
      .then(({ data }) => {
        if (active) setIds(data.data.items.map((item) => item.product?._id).filter(Boolean));
      })
      .catch((error) => {
        if (error.response?.status !== 401) console.error("Could not load favourites.", error);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const toggle = useCallback(async (productId) => {
    const exists = ids.includes(productId);
    if (exists) await api.delete(`/favourites/${productId}`);
    else await api.post(`/favourites/${productId}`);
    setIds((current) => exists
      ? current.filter((id) => id !== productId)
      : current.includes(productId) ? current : [...current, productId]);
    return !exists;
  }, [ids]);

  const value = useMemo(() => ({
    ids,
    loading,
    refresh,
    toggle,
    has: (productId) => ids.includes(productId),
  }), [ids, loading, refresh, toggle]);

  return <FavouritesContext.Provider value={value}>{children}</FavouritesContext.Provider>;
}

export function useFavourites() {
  const context = useContext(FavouritesContext);
  if (!context) throw new Error("useFavourites must be used inside FavouritesProvider.");
  return context;
}
