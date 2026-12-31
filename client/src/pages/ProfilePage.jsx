import { useState } from "react";
import { ArrowUpRight, KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import api, { getApiError } from "../services/api.js";

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const [profile, setProfile] = useState({
    name: user.name || "",
    phone: user.phone || "",
    avatar: user.avatar || "",
    address: user.address?.address || "",
    city: user.city || user.address?.city || "",
    state: user.state || user.address?.state || "",
    pincode: user.pincode || user.address?.pincode || "",
  });
  const [password, setPassword] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  async function saveProfile(event) {
    event.preventDefault();
    setProfileError("");
    setProfileSuccess("");
    setSavingProfile(true);
    try {
      await updateProfile({
        name: profile.name.trim(),
        phone: profile.phone.trim(),
        avatar: profile.avatar.trim() || null,
        address: { address: profile.address.trim() },
        city: profile.city.trim(),
        state: profile.state.trim(),
        pincode: profile.pincode.trim(),
      });
      setProfileSuccess("Your profile has been updated.");
    } catch (requestError) {
      setProfileError(getApiError(requestError));
    } finally {
      setSavingProfile(false);
    }
  }

  async function changePassword(event) {
    event.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");
    if (password.newPassword !== password.confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const { data } = await api.patch("/auth/password", {
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
      });
      setPassword({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordSuccess(data.message || "Your password has been changed.");
    } catch (requestError) {
      setPasswordError(getApiError(requestError));
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="rl-page">
      <div className="rl-container rl-profile-container">
        <header className="rl-page-heading"><div><span className="rl-eyebrow"><UserRound size={13} /> YOUR ACCOUNT</span><h1>Profile & <em>security.</em></h1><p>Keep your details current and your account secure.</p></div><Link className="rl-button rl-button-ghost" to="/dashboard">Back to dashboard <ArrowUpRight size={15} /></Link></header>
        <div className="rl-profile-grid">
          <section className="rl-profile-card">
            <div className="rl-section-heading"><div><span className="rl-eyebrow">YOUR DETAILS</span><h2>About you</h2></div><UserRound size={17} /></div>
            <form className="rl-form" onSubmit={saveProfile}>
              <label>Full name<input name="name" required minLength={2} maxLength={100} autoComplete="name" value={profile.name} onChange={(event) => setProfile((value) => ({ ...value, name: event.target.value }))} /></label>
              <label>Email address<input value={user.email} readOnly aria-readonly="true" /></label>
              <label>Phone number<input name="phone" type="tel" maxLength={20} autoComplete="tel" value={profile.phone} onChange={(event) => setProfile((value) => ({ ...value, phone: event.target.value }))} /></label>
              <label>Avatar image URL <span className="rl-optional">(optional, HTTPS)</span><input name="avatar" type="url" pattern="https://.*" title="Use a secure HTTPS image URL." value={profile.avatar} onChange={(event) => setProfile((value) => ({ ...value, avatar: event.target.value }))} placeholder="https://…" /></label>
              <label>Street or pickup address<input name="address" maxLength={200} autoComplete="street-address" value={profile.address} onChange={(event) => setProfile((value) => ({ ...value, address: event.target.value }))} /></label>
              <div className="rl-profile-fields">
                <label>City<input name="city" maxLength={100} autoComplete="address-level2" value={profile.city} onChange={(event) => setProfile((value) => ({ ...value, city: event.target.value }))} /></label>
                <label>State<input name="state" maxLength={100} autoComplete="address-level1" value={profile.state} onChange={(event) => setProfile((value) => ({ ...value, state: event.target.value }))} /></label>
                <label>Postal code<input name="pincode" maxLength={12} autoComplete="postal-code" value={profile.pincode} onChange={(event) => setProfile((value) => ({ ...value, pincode: event.target.value }))} /></label>
              </div>
              {profileError && <p className="rl-form-error" role="alert">{profileError}</p>}
              {profileSuccess && <p className="rl-form-success" role="status"><ShieldCheck size={14} /> {profileSuccess}</p>}
              <button className="rl-button rl-button-primary" type="submit" disabled={savingProfile}>{savingProfile ? "Saving…" : "Save profile"} <Save size={15} /></button>
            </form>
          </section>
          <aside className="rl-profile-card rl-security-card">
            <div className="rl-section-heading"><div><span className="rl-eyebrow">KEEP IT YOURS</span><h2>Change password</h2></div><KeyRound size={17} /></div>
            <p>Use at least 10 characters for your new password. Updating it keeps your session active.</p>
            <form className="rl-form" onSubmit={changePassword}>
              <label>Current password<input type="password" autoComplete="current-password" required maxLength={128} value={password.currentPassword} onChange={(event) => setPassword((value) => ({ ...value, currentPassword: event.target.value }))} /></label>
              <label>New password<input type="password" autoComplete="new-password" required minLength={10} maxLength={128} value={password.newPassword} onChange={(event) => setPassword((value) => ({ ...value, newPassword: event.target.value }))} /></label>
              <label>Confirm new password<input type="password" autoComplete="new-password" required value={password.confirmPassword} onChange={(event) => setPassword((value) => ({ ...value, confirmPassword: event.target.value }))} /></label>
              {passwordError && <p className="rl-form-error" role="alert">{passwordError}</p>}
              {passwordSuccess && <p className="rl-form-success" role="status"><ShieldCheck size={14} /> {passwordSuccess}</p>}
              <button className="rl-button rl-button-ghost" type="submit" disabled={savingPassword}>{savingPassword ? "Updating…" : "Update password"} <KeyRound size={15} /></button>
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
}
