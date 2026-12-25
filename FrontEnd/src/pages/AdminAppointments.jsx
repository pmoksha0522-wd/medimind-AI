import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { AlertCircle, CalendarDays, Check, Clock3, Loader2, Search, X } from "lucide-react";
import "../styles/admin-appointments.css";

const API = "http://localhost:5000/api/admin/appointments";
const STATUSES = ["all", "pending", "confirmed", "completed", "cancelled", "rejected"];

const formatDate = (value) => {
  if (!value) return "Date not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date not set" : date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
};

export default function AdminAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState("");

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(API, {
        params: { status, search: search.trim(), page: 1, limit: 100 },
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setAppointments(response.data?.appointments || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load appointments.");
    } finally { setLoading(false); }
  }, [status, search]);

  useEffect(() => {
    const timer = window.setTimeout(loadAppointments, 180);
    return () => window.clearTimeout(timer);
  }, [loadAppointments]);

  const counts = useMemo(() => STATUSES.reduce((all, value) => {
    all[value] = value === "all" ? appointments.length : appointments.filter((item) => item.status === value).length;
    return all;
  }, {}), [appointments]);

  const updateStatus = async (appointment, nextStatus) => {
    setBusyId(appointment._id);
    setNotice("");
    try {
      const path = nextStatus === "cancelled" ? `${API}/${appointment._id}/cancel` : `${API}/${appointment._id}`;
      const response = nextStatus === "cancelled"
        ? await axios.patch(path, {}, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } })
        : await axios.put(path, { status: nextStatus }, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setNotice(response.data?.message || "Appointment updated.");
      await loadAppointments();
    } catch (requestError) {
      setNotice(requestError.response?.data?.message || "Could not update appointment.");
    } finally { setBusyId(""); }
  };

  return (
    <main className="admin-appointments-page">
      <header className="admin-appt-heading"><div className="admin-appt-icon"><CalendarDays size={23} /></div><div><p>ADMINISTRATION</p><h1>Manage Appointments</h1><span>Review bookings and keep appointment status up to date.</span></div></header>
      <section className="admin-appt-toolbar">
        <label className="admin-appt-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search reason, patient, or doctor" /></label>
        <div className="admin-appt-tabs" role="tablist" aria-label="Filter appointments by status">
          {STATUSES.map((value) => <button type="button" role="tab" aria-selected={status === value} className={status === value ? "active" : ""} key={value} onClick={() => setStatus(value)}>{value[0].toUpperCase() + value.slice(1)}<span>{counts[value] || 0}</span></button>)}
        </div>
      </section>
      {notice && <div className="admin-appt-notice" role="status">{notice}</div>}
      {error ? <div className="admin-appt-state admin-appt-error"><AlertCircle size={20} />{error}<button onClick={loadAppointments}>Try again</button></div>
        : loading ? <div className="admin-appt-state"><Loader2 className="admin-appt-spin" size={24} />Loading appointments…</div>
          : appointments.length === 0 ? <div className="admin-appt-state">No appointments match these filters.</div>
            : <section className="admin-appt-list" aria-label="Appointments">
              {appointments.map((appointment) => <article className="admin-appt-card" key={appointment._id}>
                <div className="admin-appt-main">
                  <div className="admin-appt-date"><strong>{formatDate(appointment.appointmentDate)}</strong><span><Clock3 size={14} />{appointment.appointmentTime || "Time not set"}</span></div>
                  <div className="admin-appt-details"><div className="admin-appt-person-row"><strong>{appointment.patientDetails?.name || appointment.patient?.name || "Patient"}</strong><span className={`admin-appt-status status-${appointment.status || "pending"}`}>{appointment.status || "pending"}</span></div><p>with {appointment.doctor?.name || "Doctor not assigned"}{appointment.doctor?.specialization ? ` · ${appointment.doctor.specialization}` : ""}</p><p className="admin-appt-reason">{appointment.reasons?.length ? appointment.reasons.join(", ") : appointment.reason || "No reason provided"}</p><div className="admin-appt-meta"><span>{appointment.consultationType || "Consultation"}</span><span>{appointment.appointmentId || "Appointment"}</span>{Number.isFinite(Number(appointment.totalAmount)) && <span>₹{Number(appointment.totalAmount).toLocaleString("en-IN")}</span>}</div></div>
                </div>
                <div className="admin-appt-actions">
                  {appointment.status === "pending" && <button disabled={busyId === appointment._id} onClick={() => updateStatus(appointment, "confirmed")}><Check size={15} />Confirm</button>}
                  {appointment.status === "confirmed" && <button disabled={busyId === appointment._id} onClick={() => updateStatus(appointment, "completed")}><Check size={15} />Complete</button>}
                  {["pending", "confirmed"].includes(appointment.status) && <button className="cancel" disabled={busyId === appointment._id} onClick={() => updateStatus(appointment, "cancelled")}><X size={15} />Cancel</button>}
                  {busyId === appointment._id && <Loader2 size={17} className="admin-appt-spin" />}
                </div>
              </article>)}
            </section>}
    </main>
  );
}
