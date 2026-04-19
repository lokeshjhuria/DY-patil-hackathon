import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem("ds_token") || null);

  const authHeader = useCallback(() => {
    const t = localStorage.getItem("ds_token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  }, []);

  const api = useCallback(
    async (path, opts = {}) => {
      const url = `${API}${path}`;
      const headers = { "Content-Type": "application/json", ...(opts.headers || {}), ...authHeader() };
      const res = await fetch(url, {
        ...opts,
        headers,
        credentials: "include",
      });
      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try {
          const j = await res.json();
          msg = j.detail || msg;
        } catch {}
        throw new Error(msg);
      }
      return res.json();
    },
    [authHeader]
  );

  const checkAuth = useCallback(async () => {
    try {
      const data = await api("/auth/me");
      setUser(data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    // CRITICAL: If returning from OAuth callback, skip the /me check.
    if (window.location.hash?.includes("session_id=")) {
      setLoading(false);
      return;
    }
    checkAuth();
  }, [checkAuth]);

  const login = async (email, password) => {
    const { data } = await axios.post(`${API}/auth/login`, { email, password });
    localStorage.setItem("ds_token", data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const register = async (email, password, name) => {
    const { data } = await axios.post(`${API}/auth/register`, { email, password, name });
    localStorage.setItem("ds_token", data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const logout = async () => {
    try { await api("/auth/logout", { method: "POST" }); } catch {}
    localStorage.removeItem("ds_token");
    setToken(null);
    setUser(null);
  };

  const value = { user, setUser, loading, token, login, register, logout, api, checkAuth };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
