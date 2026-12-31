import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Repeat2, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getApiError } from "../services/api.js";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login, register } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function update(event) {
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate(location.state?.from || "/explore");
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-art">
        <Link className="brand auth-brand" to="/">
          <span className="brand-mark"><Repeat2 size={20} /></span>
          <span>rent<span className="brand-light">loop</span><i>.</i></span>
        </Link>
        <div className="auth-art-copy">
          <span className="eyebrow">A LITTLE MORE ROOM TO LIVE</span>
          <h2>Good things<br />go <span className="font-serif">around.</span></h2>
          <p>Find what you need. Share what you don’t. Keep the good stuff moving.</p>
        </div>
        <div className="auth-art-bottom"><ShieldCheck size={17} /> A marketplace built around neighbours.</div>
      </div>
      <div className="auth-form-side">
        <Link className="back-link auth-back" to="/"><ArrowLeft size={16} /> Back home</Link>
        <div className="auth-form-wrap">
          <span className="eyebrow">{isRegister ? "YOUR NEXT CHAPTER STARTS HERE" : "GOOD TO HAVE YOU BACK"}</span>
          <h1>{isRegister ? "Join the loop." : "Welcome back."}</h1>
          <p className="auth-subtitle">{isRegister ? "One account. Plenty of little adventures." : "Your next good find is just around the corner."}</p>
          <form className="auth-form" onSubmit={submit}>
            {isRegister && <label>Your name<input autoComplete="name" name="name" placeholder="What should we call you?" required minLength={2} maxLength={100} value={form.name} onChange={update} /></label>}
            <label>Email address<input autoComplete="email" name="email" type="email" placeholder="you@example.com" required value={form.email} onChange={update} /></label>
            <label>Password<input autoComplete={isRegister ? "new-password" : "current-password"} name="password" type="password" placeholder={isRegister ? "At least 10 characters" : "Your password"} required minLength={isRegister ? 10 : undefined} value={form.password} onChange={update} /></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-dark button-full auth-submit" type="submit" disabled={loading}>
              {loading ? "One second…" : isRegister ? "Create your account" : "Log in"} <ArrowUpRight size={16} />
            </button>
          </form>
          <p className="auth-switch">
            {isRegister ? "Already part of the loop?" : "New around here?"}
            {" "}<Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Log in" : "Join RentLoop"}</Link>
          </p>
          <div className="auth-privacy"><ShieldCheck size={15} /> Only the details needed to make rentals work.</div>
        </div>
      </div>
    </div>
  );
}
