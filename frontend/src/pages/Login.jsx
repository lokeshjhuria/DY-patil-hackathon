import React, { useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Mail, Lock, User, TerminalSquare, AlertCircle } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", password: "", name: "" });
  const [err, setErr] = useState(params.get("error") === "oauth" ? "Google sign-in failed. Try again." : "");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(""); setLoading(true);
    try {
      if (mode === "login") await login(form.email, form.password);
      else await register(form.email, form.password, form.name);
      nav("/dashboard");
    } catch (e) {
      setErr(e.message);
    } finally {
      setLoading(false);
    }
  };

  const googleSignIn = () => {
    // REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  return (
    <div className="min-h-screen grid md:grid-cols-2 bg-black text-white">
      {/* Left panel */}
      <div className="hidden md:flex flex-col justify-between p-10 border-r border-white/10 relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-40" />
        <div className="relative">
          <Link to="/" className="flex items-center gap-2 mb-16" data-testid="login-logo">
            <TerminalSquare className="w-5 h-5" />
            <span className="font-display text-xl">DevScope<span className="text-[rgb(0_229_153)]">.</span>AI</span>
          </Link>
          <div className="overline mb-4">TAGLINE</div>
          <h2 className="font-display text-5xl tracking-tighter leading-[1.05]">
            Not what you claim.<br />
            <span className="text-white/60">What your </span>
            <span className="text-[rgb(0_229_153)]">code proves.</span>
          </h2>
        </div>
        <div className="relative font-mono-data text-xs text-white/40 space-y-1">
          <div>$ devscope --github alex-demo</div>
          <div>→ fetching repos … 24</div>
          <div>→ sampling commits … 320</div>
          <div>→ ai-commit score … <span className="text-[rgb(255_204_0)]">34%</span></div>
          <div>→ overall skill … <span className="text-[rgb(0_229_153)]">82 / Advanced</span></div>
        </div>
      </div>

      {/* Form */}
      <div className="flex items-center justify-center p-6 md:p-10">
        <form
          onSubmit={submit}
          data-testid="auth-form"
          className="w-full max-w-md brutal-surface p-8 fade-up"
        >
          <div className="overline mb-3">{mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}</div>
          <h1 className="font-display text-3xl mb-6">
            {mode === "login" ? "Welcome back." : "Start your analysis."}
          </h1>

          <button
            type="button"
            onClick={googleSignIn}
            data-testid="btn-google-signin"
            className="w-full flex items-center justify-center gap-3 border border-white/20 py-3 mb-4 hover:bg-white/5 transition"
          >
            <svg className="w-4 h-4" viewBox="0 0 48 48">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.7-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z" />
              <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 9.8-2 13.4-5.2l-6.2-5.2c-2 1.4-4.5 2.3-7.2 2.3-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4 5.6l6.2 5.2c-.4.4 6.6-4.8 6.6-14.8 0-1.3-.1-2.3-.5-3.5z" />
            </svg>
            <span className="text-sm">Continue with Google</span>
          </button>

          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-[1px] bg-white/10" />
            <div className="overline">OR</div>
            <div className="flex-1 h-[1px] bg-white/10" />
          </div>

          {mode === "register" && (
            <Field icon={User} label="Name" data-testid="input-name"
              value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
          )}
          <Field icon={Mail} label="Email" type="email" data-testid="input-email"
            value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
          <Field icon={Lock} label="Password" type="password" data-testid="input-password"
            value={form.password} onChange={(v) => setForm({ ...form, password: v })} />

          {err && (
            <div className="flex items-center gap-2 text-xs text-[rgb(255_51_102)] mb-3" data-testid="auth-error">
              <AlertCircle className="w-3.5 h-3.5" /> {err}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            data-testid="btn-submit-auth"
            className="w-full bg-white text-black py-3 font-medium hover:bg-white/90 disabled:opacity-50 transition"
          >
            {loading ? "Working…" : mode === "login" ? "Sign in" : "Create account"}
          </button>

          <div className="text-sm text-white/60 text-center mt-5">
            {mode === "login" ? (
              <>New here?{" "}
                <button type="button" className="text-white underline" onClick={() => setMode("register")} data-testid="switch-register">
                  Create an account
                </button>
              </>
            ) : (
              <>Already have one?{" "}
                <button type="button" className="text-white underline" onClick={() => setMode("login")} data-testid="switch-login">
                  Sign in
                </button>
              </>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function Field({ icon: Icon, label, type = "text", value, onChange, ...rest }) {
  return (
    <div className="mb-4">
      <label className="overline block mb-2">{label}</label>
      <div className="flex items-center gap-2 border border-white/10 bg-black/40 px-3 focus-within:border-white/30 transition-colors">
        <Icon className="w-4 h-4 text-white/40" />
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="bg-transparent flex-1 py-3 outline-none text-sm placeholder:text-white/30"
          {...rest}
        />
      </div>
    </div>
  );
}
