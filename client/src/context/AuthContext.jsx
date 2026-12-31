import { createContext, useContext, useEffect, useMemo, useState } from "react";
import api from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    api.get("/auth/me")
      .then(({ data }) => {
        if (active) setUser(data.data.user);
      })
      .catch((error) => {
        if (error.response?.status !== 401 && active) {
          console.error("Could not restore the RentLoop session.", error);
        }
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const value = useMemo(() => ({
    user,
    ready,
    async login(credentials) {
      const { data } = await api.post("/auth/login", credentials);
      setUser(data.data.user);
      return data.data.user;
    },
    async register(details) {
      const { data } = await api.post("/auth/register", details);
      setUser(data.data.user);
      return data.data.user;
    },
    async updateProfile(details) {
      const { data } = await api.patch("/auth/profile", details);
      setUser(data.data.user);
      return data.data.user;
    },
    async logout() {
      await api.post("/auth/logout");
      setUser(null);
    },
  }), [ready, user]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
