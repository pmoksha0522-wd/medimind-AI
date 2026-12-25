import { useEffect, useState } from "react";
import axios from "axios";
import { AlertCircle, CheckCircle2, Loader2, Mail, Phone, Save, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "../styles/admin-profile.css";

export default function AdminProfile() {
  const { user, login: updateSession } = useAuth();
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", phone: user?.phone || "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    axios.get(`http://localhost:5000/api/admin/users/${user?.id || user?._id}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    }).then((response) => {
      if (active && response.data?.user) setForm({ name: response.data.user.name || "", email: response.data.user.email || "", phone: response.data.user.phone || "" });
    }).catch((requestError) => {
      if (active) setError(requestError.response?.data?.message || "Unable to load your profile.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user?.id, user?._id]);

  const saveProfile = async (event) => {
    event.preventDefault();
    setError(""); setSuccess("");
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    if (name.length < 2 || name.length > 120) return setError("Enter a name between 2 and 120 characters.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setError("Enter a valid email address.");
    if (phone && phone.replace(/\D/g, "").length < 7) return setError("Enter a valid phone number or leave it blank.");
    setSaving(true);
    try {
      const response = await axios.put(`http://localhost:5000/api/admin/users/${user?.id || user?._id}`, { name, email, phone }, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      const saved = response.data?.user;
      if (!saved) throw new Error(response.data?.message || "Profile update failed.");
      const token = localStorage.getItem("token");
      updateSession({ token, user: { ...user, id: user?.id || saved._id, _id: user?._id || saved._id, name: saved.name, email: saved.email, phone: saved.phone || "", role: "admin", isVerified: saved.isVerified ?? true } });
      setForm({ name: saved.name || "", email: saved.email || "", phone: saved.phone || "" });
      setSuccess("Your admin profile has been updated.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Unable to save profile.");
    } finally { setSaving(false); }
  };

  return (
    <main className="admin-profile-page">
      <header className="admin-profile-heading"><div className="admin-profile-mark"><ShieldCheck size={23} /></div><div><p>ADMINISTRATION</p><h1 id="admin-profile-title">Admin Profile</h1><span>Manage the contact details on your administrator account.</span></div></header>
      {loading ? <div className="admin-profile-state"><Loader2 size={22} className="admin-profile-spin" />Loading profile…</div> : <div className="admin-profile-layout">
        <section className="admin-profile-summary"><div className="admin-profile-avatar"><UserRound size={29} /></div><h2>{form.name || "Admin User"}</h2><span className="admin-profile-role"><ShieldCheck size={14} /> Administrator</span><p>Profile information is used for your account and admin activity.</p><div className="admin-profile-summary-contact"><span><Mail size={15} />{form.email || "Email not provided"}</span><span><Phone size={15} />{form.phone || "Phone not provided"}</span></div></section>
        <section className="admin-profile-form-card"><div className="admin-profile-form-heading"><h2>Personal details</h2><p>Update your administrator contact information.</p></div>
          {error && <div className="admin-profile-alert error" role="alert"><AlertCircle size={17} />{error}</div>}
          {success && <div className="admin-profile-alert success" role="status"><CheckCircle2 size={17} />{success}</div>}
          <form onSubmit={saveProfile}>
            <label>Full name<input value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} autoComplete="name" required maxLength={120} /></label>
            <label>Email address<input type="email" value={form.email} onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))} autoComplete="email" required /></label>
            <label>Phone number<input type="tel" value={form.phone} onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))} autoComplete="tel" /></label>
            <button type="submit" disabled={saving}>{saving ? <><Loader2 size={16} className="admin-profile-spin" />Saving…</> : <><Save size={16} />Save profile</>}</button>
          </form>
        </section>
      </div>}
    </main>
  );
}
