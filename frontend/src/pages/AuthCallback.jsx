import React, { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
 * Handles session_id from Emergent Google OAuth redirect fragment.
 */
export default function AuthCallback() {
  const nav = useNavigate();
  const location = useLocation();
  const { setUser, api } = useAuth();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;
    const hash = location.hash || window.location.hash;
    const match = hash.match(/session_id=([^&]+)/);
    if (!match) {
      nav("/login");
      return;
    }
    const session_id = match[1];
    (async () => {
      try {
        const res = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/auth/google-callback`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ session_id }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "oauth failed");
        setUser(data.user);
        nav("/dashboard", { state: { user: data.user }, replace: true });
      } catch (e) {
        console.error(e);
        nav("/login?error=oauth");
      }
    })();
  }, []); // eslint-disable-line

  return (
    <div className="min-h-screen flex items-center justify-center bg-black text-white">
      <div className="overline">Completing sign-in…</div>
    </div>
  );
}
