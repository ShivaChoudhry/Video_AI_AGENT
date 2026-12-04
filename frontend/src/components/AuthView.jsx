import React, { useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Flame,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import { parseJsonSafe } from "../utils/helpers";

export default function AuthView({ health, onAuthSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (mode === "register" && password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body =
        mode === "login"
          ? { email: cleanEmail, password }
          : { name: name.trim(), email: cleanEmail, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || `Authentication failed (${res.status}).`);
      }

      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell auth-shell">
      <div className="ambient-bg" />

      <div className="auth-container">
        <div className="auth-brand-bar">
          <div className="brand-card" style={{ padding: 0 }}>
            <div className="brand-icon">
              <Flame size={20} />
            </div>
            <div>
              <div className="brand-title-row">
                <span className="brand-title">MeetMind AI</span>
                <span className="brand-tag">RAG v2</span>
              </div>
              <div className="brand-sub">Audio &amp; Video Intelligence</div>
            </div>
          </div>

          <div className="live-cognition-pill">
            <span
              className={`pulse-dot ${
                health?.pythonEngine === "connected" ? "" : "offline"
              }`}
            />
            DB: {health?.storage || "connecting"}
          </div>
        </div>

        <section className="glass-panel auth-card">
          <div className="pill-badge" style={{ marginBottom: 16 }}>
            <ShieldCheck size={13} /> SECURE WORKSPACE ACCESS
          </div>

          <h1 className="auth-heading">
            {mode === "login" ? (
              <>
                Welcome back to <span className="mint-text">MeetMind.</span>
              </>
            ) : (
              <>
                Create your <span className="mint-text">RAG Workspace.</span>
              </>
            )}
          </h1>
          <p className="auth-subtitle">
            {mode === "login"
              ? "Sign in with your email and password to access your indexed transcripts, summaries, and continuous RAG Q&A."
              : "Register with your email to save personal YouTube analyses, meeting notes, and vector chat history."}
          </p>

          <div className="mode-switch" style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr" }}>
            <button
              type="button"
              className={`mode-btn ${mode === "login" ? "active" : ""}`}
              style={{ justifyContent: "center" }}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`mode-btn ${mode === "register" ? "active" : ""}`}
              style={{ justifyContent: "center" }}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Create Account
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === "register" && (
              <div className="auth-field">
                <label>Full Name</label>
                <div className="auth-input-wrap">
                  <User size={16} className="auth-input-icon" />
                  <input
                    type="text"
                    placeholder="Shiva Choudhry"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                  />
                </div>
              </div>
            )}

            <div className="auth-field">
              <label>Email Address</label>
              <div className="auth-input-wrap">
                <Mail size={16} className="auth-input-icon" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={loading}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="auth-field">
              <label>Password</label>
              <div className="auth-input-wrap">
                <Lock size={16} className="auth-input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={
                    mode === "register" ? "Minimum 6 characters" : "Enter password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  onClick={() => setShowPassword((v) => !v)}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <div className="error-banner" style={{ marginTop: 0 }}>{error}</div>}

            <button
              type="submit"
              className="btn-mint-gradient"
              style={{ width: "100%", marginTop: 4 }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 size={17} className="spin" />{" "}
                  {mode === "login" ? "Signing In..." : "Creating Account..."}
                </>
              ) : (
                <>
                  {mode === "login" ? "Sign In" : "Create Account"}{" "}
                  <ArrowRight size={17} />
                </>
              )}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
