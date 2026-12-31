import { useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Repeat2, ShieldCheck } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getApiError } from "../services/api.js";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { login, register, updateProfile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "", terms: false });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);

  function update(event) {
    const { name, value, checked, type } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
    setFieldErrors((previous) => ({ ...previous, [name]: "" }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    if (isRegister && form.password !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match." });
      return;
    }
    if (isRegister && !form.terms) {
      setError("Please accept the terms to create an account.");
      return;
    }

    setLoading(true);
    try {
      let notice;
      if (isRegister) {
        await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
        if (form.phone.trim()) {
          try {
            await updateProfile({ phone: form.phone.trim() });
          } catch {
            notice = "Your account is ready, but we couldn’t save your phone number. You can add it to your profile later.";
          }
        }
      } else {
        await login({ email: form.email.trim(), password: form.password });
      }
      navigate(location.state?.from || "/dashboard", { replace: true, state: notice ? { notice } : undefined });
    } catch (requestError) {
      setError(getApiError(requestError));
      const errors = requestError.response?.data?.errors;
      if (Array.isArray(errors)) {
        setFieldErrors(Object.fromEntries(errors.map((item) => [item.field || item.path || item.param, item.message || item.msg])));
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rl-auth-page">
      <section className="rl-auth-visual">
        <Link className="brand" to="/" aria-label="RentLoop home"><span className="brand-mark"><Repeat2 size={20} /></span><span className="brand-name">rentloop<span className="brand-dot">.</span></span></Link>
        <div className="rl-auth-visual-copy"><span className="rl-eyebrow">A LITTLE MORE ROOM TO LIVE</span><h1>Good things<br />go <em>around.</em></h1><p>Find what you need. Share what you don’t. Keep the good stuff moving.</p></div>
        <div className="rl-auth-visual-image"><img src="https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=1000&q=85" alt="A tent beside a quiet mountain lake" /><span><ShieldCheck size={15} /> MADE FOR THE IN-BETWEEN</span></div>
        <span className="rl-auth-index">RENTLOOP / 2026</span>
      </section>
      <section className="rl-auth-form-side">
        <Link className="rl-back-link" to="/"><ArrowLeft size={15} /> Back to home</Link>
        <div className="rl-auth-card">
          <span className="rl-eyebrow">{isRegister ? "YOUR NEXT CHAPTER STARTS HERE" : "GOOD TO HAVE YOU BACK"}</span>
          <h2>{isRegister ? "Join the loop." : "Welcome back."}</h2>
          <p className="rl-auth-intro">{isRegister ? "One account. Plenty of little adventures." : "Your next good find is just around the corner."}</p>
          <form className="rl-form" onSubmit={submit}>
            {isRegister && <label>Full name<input autoComplete="name" name="name" required minLength={2} maxLength={100} value={form.name} onChange={update} aria-invalid={Boolean(fieldErrors.name)} />{fieldErrors.name && <small className="rl-field-error">{fieldErrors.name}</small>}</label>}
            <label>Email address<input autoComplete="email" name="email" type="email" required value={form.email} onChange={update} aria-invalid={Boolean(fieldErrors.email)} />{fieldErrors.email && <small className="rl-field-error">{fieldErrors.email}</small>}</label>
            {isRegister && <label>Phone number <span className="rl-optional">(optional)</span><input autoComplete="tel" name="phone" type="tel" maxLength={20} value={form.phone} onChange={update} aria-invalid={Boolean(fieldErrors.phone)} />{fieldErrors.phone && <small className="rl-field-error">{fieldErrors.phone}</small>}</label>}
            <label>Password
              <span className="rl-password-wrap"><input autoComplete={isRegister ? "new-password" : "current-password"} name="password" type={showPassword ? "text" : "password"} required minLength={isRegister ? 10 : undefined} maxLength={128} value={form.password} onChange={update} aria-invalid={Boolean(fieldErrors.password)} /><button className="rl-password-toggle" type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span>
              {isRegister && <small className="rl-field-hint">Use at least 10 characters.</small>}{fieldErrors.password && <small className="rl-field-error">{fieldErrors.password}</small>}
            </label>
            {isRegister && <label>Confirm password<input autoComplete="new-password" name="confirmPassword" type={showPassword ? "text" : "password"} required value={form.confirmPassword} onChange={update} aria-invalid={Boolean(fieldErrors.confirmPassword)} />{fieldErrors.confirmPassword && <small className="rl-field-error">{fieldErrors.confirmPassword}</small>}</label>}
            {isRegister && <div className="rl-role-note"><ShieldCheck size={16} /><span>One account can rent and list. Account roles are managed by RentLoop.</span></div>}
            {isRegister && <label className="rl-checkbox-label"><input name="terms" type="checkbox" checked={form.terms} onChange={update} /><span>I agree to the <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy Policy</Link>.</span></label>}
            {error && <p className="rl-form-error" role="alert">{error}</p>}
            <button className="rl-button rl-button-primary rl-button-full rl-auth-submit" type="submit" disabled={loading}>{loading ? "One second…" : isRegister ? "Create your account" : "Log in"} <ArrowRight size={16} /></button>
          </form>
          <p className="rl-auth-switch">{isRegister ? "Already part of the loop?" : "New around here?"} <Link to={isRegister ? "/login" : "/register"} state={location.state}>{isRegister ? "Log in" : "Create an account"}</Link></p>
          <p className="rl-auth-cookie-note"><ShieldCheck size={14} /> Your password is never stored in this browser.</p>
        </div>
      </section>
    </div>
  );
}
