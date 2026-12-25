import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { AlertCircle, Check, Loader2, Mail, Phone, Search, Shield, UserRound, Users } from "lucide-react";
import "../styles/admin-users.css";

const API = "http://localhost:5000/api/admin/users";
const ROLES = ["all", "patient", "doctor", "admin"];

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [busyId, setBusyId] = useState("");

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(API, { params: { search: search.trim(), role, page: 1, limit: 100 }, headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setUsers(response.data?.users || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load users.");
    } finally { setLoading(false); }
  }, [search, role]);

  useEffect(() => {
    const timer = window.setTimeout(loadUsers, 180);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  const toggleStatus = async (user) => {
    setBusyId(user._id);
    setNotice("");
    try {
      const response = await axios.patch(`${API}/${user._id}/deactivate`, {}, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setNotice(response.data?.message || "Account status updated.");
      await loadUsers();
    } catch (requestError) {
      setNotice(requestError.response?.data?.message || "Could not update this account.");
    } finally { setBusyId(""); }
  };

  return (
    <main className="admin-users-page">
      <header className="admin-users-heading"><div className="admin-users-mark"><Users size={23} /></div><div><p>ADMINISTRATION</p><h1>User Management</h1><span>Search accounts, review access roles, and manage account availability.</span></div></header>
      <section className="admin-users-toolbar">
        <label className="admin-users-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name or email" /></label>
        <label className="admin-users-role"><span>Role</span><select value={role} onChange={(event) => setRole(event.target.value)}>{ROLES.map((item) => <option key={item} value={item}>{item === "all" ? "All roles" : item[0].toUpperCase() + item.slice(1)}</option>)}</select></label>
        <span className="admin-users-count">{users.length} accounts</span>
      </section>
      {notice && <div className="admin-users-notice" role="status">{notice}</div>}
      {error ? <div className="admin-users-state admin-users-error"><AlertCircle size={20} />{error}<button onClick={loadUsers}>Try again</button></div>
        : loading ? <div className="admin-users-state"><Loader2 size={24} className="admin-users-spin" />Loading accounts…</div>
          : users.length === 0 ? <div className="admin-users-state">No accounts match these filters.</div>
            : <section className="admin-users-list" aria-label="User accounts">{users.map((user) => {
              const active = user.role === "doctor" ? user.isAvailable !== false : user.isAvailable !== false;
              const Icon = user.role === "admin" ? Shield : UserRound;
              return <article className="admin-user-card" key={user._id}>
                <div className="admin-user-identity"><div className={`admin-user-avatar role-${user.role}`}><Icon size={20} /></div><div className="admin-user-copy"><div className="admin-user-title"><h2>{user.role === "doctor" && !/^dr\.?\s/i.test(user.name || "") ? `Dr. ${user.name || "Unnamed account"}` : user.name || "Unnamed account"}</h2><span className={`admin-user-role role-${user.role}`}>{user.role}</span></div><div className="admin-user-contact"><span><Mail size={14} />{user.email || "No email"}</span><span><Phone size={14} />{user.phone || "No phone"}</span></div>{user.role === "doctor" && <p className="admin-user-specialty">{user.specialization || "Specialty not provided"}</p>}</div></div>
                <div className="admin-user-account"><span className={`admin-user-state-pill ${active ? "active" : "inactive"}`}>{active ? "Active" : "Inactive"}</span><span className={`admin-user-verified ${user.isVerified ? "verified" : "unverified"}`}>{user.isVerified ? "Verified" : "Verification pending"}</span><button type="button" disabled={busyId === user._id || user.role === "admin"} title={user.role === "admin" ? "Admin account status is managed separately" : undefined} onClick={() => toggleStatus(user)}>{busyId === user._id ? <Loader2 size={15} className="admin-users-spin" /> : active ? <><AlertCircle size={15} />Deactivate</> : <><Check size={15} />Activate</>}</button></div>
              </article>;
            })}</section>}
    </main>
  );
}
