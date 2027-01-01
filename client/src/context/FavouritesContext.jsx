import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useAuth } from "./AuthContext.jsx";
import api, { getApiError } from "../services/api.js";

const FavouritesContext = createContext(null);

export function FavouritesProvider({ children }) {
  const { user } = useAuth();
  const userId = user?._id || null;
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!userId) {
      setProducts([]);
      setTotal(0);
      setError("");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/favourites", { params: { limit: 100 } });
      setProducts(data.data.items.map((item) => item.product).filter(Boolean));
      setTotal(data.data.pagination.total);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    let active = true;
    if (!userId) {
      setProducts([]);
      setTotal(0);
      setError("");
      setLoading(false);
      return undefined;
    }
    setLoading(true);
    setError("");
    api.get("/favourites", { params: { limit: 100 } })
      .then(({ data }) => {
        if (active) {
          setProducts(data.data.items.map((item) => item.product).filter(Boolean));
          setTotal(data.data.pagination.total);
        }
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const ids = useMemo(() => products.map((product) => String(product._id)), [products]);

  const toggle = useCallback(async (productId, product) => {
    const normalizedId = String(productId);
    const exists = ids.includes(normalizedId);
    if (exists) {
      await api.delete(`/favourites/${normalizedId}`);
      setProducts((current) => current.filter((item) => String(item._id) !== normalizedId));
      setTotal((current) => Math.max(0, current - 1));
    } else {
      await api.post(`/favourites/${normalizedId}`);
      setProducts((current) => current.some((item) => String(item._id) === normalizedId) || !product
        ? current
        : [...current, product]);
      setTotal((current) => current + 1);
    }
    return !exists;
  }, [ids]);

  const value = useMemo(() => ({
    ids,
    products,
    total,
    loading,
    error,
    refresh,
    toggle,
    has: (productId) => ids.includes(String(productId)),
  }), [ids, products, total, loading, error, refresh, toggle]);

  return <FavouritesContext.Provider value={value}>{children}</FavouritesContext.Provider>;
}

export function useFavourites() {
  const context = useContext(FavouritesContext);
  if (!context) throw new Error("useFavourites must be used inside FavouritesProvider.");
  return context;
}
