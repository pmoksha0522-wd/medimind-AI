import { useEffect, useState } from "react";
import axios from "axios";
import { AlertCircle, Loader2, Mail, Phone, Search, Stethoscope, UserRound } from "lucide-react";
import "../styles/admin-people.css";

const API = "http://localhost:5000/api/admin";

export default function AdminPeople({ kind }) {
  const isDoctors = kind === "doctors";
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const response = await axios.get(`${API}/${kind}`, {
          params: { search: search.trim(), page: 1, limit: 100 },
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        if (!active) return;
        const receivedItems = response.data?.[kind] || [];
        let visibleItems = receivedItems;
        if (isDoctors) {
          const doctorIndexes = new Map();
          visibleItems = [];
          receivedItems.forEach((person) => {
            const normalizedName = String(person.name || "")
              .replace(/^dr\.?\s*/i, "")
              .trim()
              .toLocaleLowerCase()
              .replace(/\s+/g, " ");
            const identity = normalizedName || String(person.email || person._id || "").trim().toLocaleLowerCase();
            if (!identity || !doctorIndexes.has(identity)) {
              doctorIndexes.set(identity, visibleItems.length);
              visibleItems.push(person);
              return;
            }

            const existingIndex = doctorIndexes.get(identity);
            if (!visibleItems[existingIndex].isAvailable && person.isAvailable) {
              visibleItems[existingIndex] = person;
            }
          });
        }
        setItems(visibleItems);
        setTotal(Math.max(0, (response.data?.total || receivedItems.length) - (receivedItems.length - visibleItems.length)));
      } catch (requestError) {
        if (active) setError(requestError.response?.data?.message || `Unable to load ${kind}.`);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [kind, search]);

  const Icon = isDoctors ? Stethoscope : UserRound;
  const title = isDoctors ? "Manage Doctors" : "Manage Patients";

  return (
    <main className="admin-people-page">
      <header className="admin-people-heading">
        <div className="admin-people-mark"><Icon size={23} /></div>
        <div><p>ADMINISTRATION</p><h1>{title}</h1><span>{isDoctors ? "Review provider profiles and directory availability." : "Review patient accounts and contact information."}</span></div>
      </header>
      <section className="admin-people-toolbar" aria-label={`${title} filters`}>
        <label className="admin-people-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${isDoctors ? "doctors" : "patients"} by name or email`} /></label>
        <span className="admin-people-count">{total} {isDoctors ? "doctors" : "patients"}</span>
      </section>
      {loading ? <div className="admin-people-state"><Loader2 className="admin-people-spin" size={24} />Loading {isDoctors ? "doctors" : "patients"}…</div>
        : error ? <div className="admin-people-state admin-people-error"><AlertCircle size={20} />{error}</div>
          : items.length === 0 ? <div className="admin-people-state">No {isDoctors ? "doctors" : "patients"} found.</div>
            : <section className="admin-people-grid" aria-label={title}>
              {items.map((person) => (
                <article className="admin-person-card" key={person._id}>
                  <div className="admin-person-top">
                    <div className="admin-person-avatar">{person.name?.trim()?.[0]?.toUpperCase() || <Icon size={20} />}</div>
                    <div className="admin-person-name"><h2>{person.name ? (isDoctors && !/^dr\.?\s/i.test(person.name.trim()) ? `Dr. ${person.name}` : person.name) : "Unnamed account"}</h2><span>{isDoctors ? person.specialization || "Specialty not provided" : `Patient · ${person.age ? `${person.age} years` : "Age not provided"}`}</span></div>
                    {isDoctors && <span className={`admin-person-status ${person.isAvailable ? "available" : "unavailable"}`}>{person.isAvailable ? "Available" : "Unavailable"}</span>}
                  </div>
                  <div className="admin-person-contact"><span><Mail size={15} />{person.email || "Email not provided"}</span><span><Phone size={15} />{person.phone || "Phone not provided"}</span></div>
                  {isDoctors && <div className="admin-person-footer"><span>{person.experience ? `${person.experience} years experience` : "Experience not provided"}</span><span>{person.isVerified ? "Verified" : "Verification pending"}</span></div>}
                </article>
              ))}
            </section>}
    </main>
  );
}
