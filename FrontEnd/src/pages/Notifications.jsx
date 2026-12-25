import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Activity, AlertCircle, Bell, CalendarDays, CheckCheck, Clock3, FileText, HeartPulse, Loader2, Pill, Stethoscope } from "lucide-react";
import "../styles/Notifications.css";

const API = "http://localhost:5000/api/notifications";
const icons = { appointment: CalendarDays, report: FileText, symptom: HeartPulse, reminder: Pill, doctor: Stethoscope, health: Activity };

const formatTime = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const delta = Date.now() - date.getTime();
  if (delta < 60_000) return "Just now";
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)}m ago`;
  if (delta < 86_400_000) return `${Math.floor(delta / 3_600_000)}h ago`;
  return date.toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
};

export default function Notifications() {
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await axios.get(API, { params: { limit: 50 }, headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setItems(response.data?.notifications || []);
      setUnreadCount(response.data?.unreadCount || 0);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load notifications.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadNotifications(); }, [loadNotifications]);

  const visibleItems = useMemo(() => filter === "unread" ? items.filter((item) => !item.isRead) : items, [filter, items]);

  const markRead = async (item) => {
    if (item.isRead) return;
    setBusyId(item._id);
    try {
      await axios.patch(`${API}/${item._id}/read`, {}, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setItems((current) => current.map((entry) => entry._id === item._id ? { ...entry, isRead: true } : entry));
      setUnreadCount((count) => Math.max(0, count - 1));
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update notification.");
    } finally { setBusyId(""); }
  };

  const markAllRead = async () => {
    setBusyId("all");
    try {
      await axios.patch(`${API}/read-all`, {}, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
      setItems((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to mark notifications as read.");
    } finally { setBusyId(""); }
  };

  return (
    <main className="notifications-page">
      <header className="notifications-heading"><div className="notifications-mark"><Bell size={22} /></div><div><p>YOUR UPDATES</p><h1>Notifications</h1><span>Appointment, care, and account updates in one place.</span></div><div className="notifications-unread-count"><strong>{unreadCount}</strong><span>unread</span></div></header>
      <section className="notifications-toolbar"><div className="notifications-filters"><button className={filter === "all" ? "active" : ""} onClick={() => setFilter("all")}>All <span>{items.length}</span></button><button className={filter === "unread" ? "active" : ""} onClick={() => setFilter("unread")}>Unread <span>{unreadCount}</span></button></div><button className="notifications-mark-all" onClick={markAllRead} disabled={!unreadCount || busyId === "all"}>{busyId === "all" ? <Loader2 size={16} className="notifications-spin" /> : <CheckCheck size={16} />}Mark all read</button></section>
      {error && <div className="notifications-error" role="alert"><AlertCircle size={17} />{error}<button onClick={loadNotifications}>Retry</button></div>}
      {loading ? <div className="notifications-state"><Loader2 size={24} className="notifications-spin" />Loading notifications…</div>
        : visibleItems.length === 0 ? <div className="notifications-empty"><div><Bell size={22} /></div><h2>{filter === "unread" ? "You’re all caught up" : "No notifications yet"}</h2><p>{filter === "unread" ? "New unread updates will appear here." : "Updates about appointments and your account will appear here."}</p></div>
          : <section className="notifications-list" aria-label="Notification list">{visibleItems.map((item) => {
            const key = String(item.type || "").toLowerCase();
            const Icon = Object.entries(icons).find(([name]) => key.includes(name))?.[1] || Bell;
            return <article key={item._id} className={`notification-card ${item.isRead ? "read" : "unread"}`}>
              <div className="notification-card-icon"><Icon size={19} /></div><div className="notification-card-body"><div className="notification-card-title"><h2>{item.title}</h2>{!item.isRead && <span>New</span>}</div><p>{item.message}</p><small><Clock3 size={13} />{formatTime(item.createdAt)}</small></div>
              {!item.isRead && <button className="notification-read-btn" disabled={busyId === item._id} onClick={() => markRead(item)}>{busyId === item._id ? <Loader2 size={15} className="notifications-spin" /> : <CheckCheck size={15} />}Mark read</button>}
            </article>;
          })}</section>}
    </main>
  );
}
