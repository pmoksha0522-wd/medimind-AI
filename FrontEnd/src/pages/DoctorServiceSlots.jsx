import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import { ArrowLeft, CalendarDays, ChevronLeft, ChevronRight, Save, Trash2, Video, Phone, Building2, Home, Loader2 } from "lucide-react";
import "../styles/doctor-service-slots.css";

const API = "http://localhost:5000/api";
const TYPES = [
  { id: "video", label: "Video Consultation", Icon: Video },
  { id: "phone", label: "Phone Consultation", Icon: Phone },
  { id: "clinic", label: "Clinic Consultation", Icon: Building2 },
  { id: "home-visit", label: "Home Visit Consultation", Icon: Home },
];
const dayKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const timeLabel = (minute) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
const isValidTime = (time) => typeof time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
const toMinutes = (time) => isValidTime(time) ? Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) : 0;
const formatClock = (time) => {
  if (!isValidTime(time)) return time;
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours >= 12 ? "PM" : "AM"}`;
};
const WEEKDAY_LABELS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function DoctorServiceSlots() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [weekStart, setWeekStart] = useState(() => {
    const date = new Date(); date.setDate(date.getDate() - ((date.getDay() + 6) % 7)); date.setHours(0, 0, 0, 0); return date;
  });
  const [type, setType] = useState(() => {
    const savedType = localStorage.getItem("doctorServiceSlotType");
    return TYPES.some((item) => item.id === savedType) ? savedType : "video";
  });
  const [profile, setProfile] = useState(null);
  const [schedule, setSchedule] = useState({});
  const [appointments, setAppointments] = useState([]);
  const [drag, setDrag] = useState(null);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null);
  const [editError, setEditError] = useState("");
  const [scheduleDirty, setScheduleDirty] = useState(false);
  const suppressClick = useRef(false);
  const dragRef = useRef(null);
  const dragColumnRef = useRef(null);
  const savingRef = useRef(false);
  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => { const date = new Date(weekStart); date.setDate(date.getDate() + index); return date; }), [weekStart]);
  const recoverDoctorSession = (error) => {
    const status = error?.response?.status;
    if (status !== 401 && status !== 404) return false;
    logout();
    navigate("/login", {
      replace: true,
      state: { authMessage: "Your doctor session is out of date. Please sign in again with the doctor account." },
    });
    return true;
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    axios.get(`${API}/profile/doctor`, { headers: { Authorization: `Bearer ${token}` } }).then(({ data }) => {
      const doctor = data.doctor; setProfile(doctor);
      const next = {};
      for (const slot of doctor.serviceSlotSchedules || []) {
        const key = `${slot.consultationType}:${slot.dayOfWeek}`;
        next[key] ||= [];
        if (isValidTime(slot.startTime) && isValidTime(slot.endTime) && slot.startTime < slot.endTime) next[key].push({ startTime: slot.startTime, endTime: slot.endTime });
      }
      const doctorKey = doctor.id || doctor._id;
      const cacheKey = `doctorServiceSlotSchedule:${doctorKey}`;
      const cleanupKey = `doctorServiceSlotLegacyCleanup:${doctorKey}`;
      let cached = null;
      try { cached = JSON.parse(localStorage.getItem(cacheKey) || "null"); } catch { cached = null; }
      if ((doctor.serviceSlotSchedules || []).length) {
        const hasBeenCleaned = localStorage.getItem(cleanupKey) === "done";
        const keeperType = type;
        const keeperDays = new Map(WEEKDAY_LABELS.map((_, dayOfWeek) => [
          dayOfWeek,
          new Set((next[`${keeperType}:${dayOfWeek}`] || []).map((slot) => `${slot.startTime}-${slot.endTime}`))
        ]));
        let cleaned = false;
        if (!hasBeenCleaned && [...keeperDays.values()].some((slots) => slots.size > 0)) {
          for (const { id } of TYPES) {
            if (id === keeperType) continue;
            for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
              const key = `${id}:${dayOfWeek}`;
              const currentSlots = next[key] || [];
              const keptSlots = currentSlots.filter((slot) => !keeperDays.get(dayOfWeek).has(`${slot.startTime}-${slot.endTime}`));
              if (keptSlots.length !== currentSlots.length) cleaned = true;
              next[key] = keptSlots;
            }
          }
        }
        setSchedule(next);
        localStorage.setItem(cacheKey, JSON.stringify(next));
        if (cleaned) {
          setScheduleDirty(true);
          setNotice(`Removed matching duplicate blocks from other services. Keeping them under ${TYPES.find((item) => item.id === keeperType)?.label}.`);
        } else {
          localStorage.setItem(cleanupKey, "done");
        }
      } else if (cached && typeof cached === "object") {
        setSchedule(cached);
        setScheduleDirty(true);
        setNotice("Restored your last calendar edits. Saving them to your doctor profile…");
      } else {
        setSchedule(next);
      }
    }).catch((error) => {
      if (!recoverDoctorSession(error)) setNotice(error.response?.data?.message || "Could not load your profile availability.");
    });
  }, []);
  useEffect(() => { localStorage.setItem("doctorServiceSlotType", type); }, [type]);
  useEffect(() => {
    const doctorKey = profile?.id || profile?._id;
    if (!doctorKey || !Object.keys(schedule).length) return;
    localStorage.setItem(`doctorServiceSlotSchedule:${doctorKey}`, JSON.stringify(schedule));
  }, [profile?.id, profile?._id, schedule]);
  useEffect(() => {
    const token = localStorage.getItem("token");
    const startDate = dayKey(days[0]); const endDate = dayKey(days[6]);
    axios.get(`${API}/appointments/doctor/schedule`, { params: { startDate, endDate }, headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => setAppointments(data.appointments || []))
      .catch(() => setAppointments([]));
  }, [days]);

  const isPastDay = (date) => {
    const selected = new Date(date);
    selected.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return selected < today;
  };
  const getSlots = (date) => schedule[`${type}:${date.getDay()}`] || [];
  const selectedType = TYPES.find((item) => item.id === type);
  const savedAvailability = (profile?.serviceSlotSchedules || []).filter((slot) =>
    isValidTime(slot.startTime) && isValidTime(slot.endTime) && slot.startTime < slot.endTime
  ).map((slot) => ({
    service: TYPES.find((service) => service.id === slot.consultationType),
    day: WEEKDAY_LABELS[slot.dayOfWeek],
    slot
  })).filter((item) => item.service);
  const minuteAt = (clientY, element) => {
    const bounds = element.getBoundingClientRect();
    if (!bounds.height) return 0;
    return Math.max(0, Math.min(1410, Math.floor((clientY - bounds.top) / bounds.height * 48) * 30));
  };
  const onPointerDown = (event, date) => {
    if (isPastDay(date)) {
      setNotice(`Past dates cannot be selected. ${date.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit", year: "numeric" })} is in the past.`);
      return;
    }
    if (!(event.target instanceof Element) || event.target.closest(".service-event")) return;
    const start = minuteAt(event.clientY, event.currentTarget);
    event.preventDefault();
    const nextDrag = { date, start, end: start };
    dragRef.current = nextDrag;
    dragColumnRef.current = event.currentTarget;
    setDrag(nextDrag);
  };
  useEffect(() => {
    const handleMove = (event) => {
      const active = dragRef.current;
      if (!active || !dragColumnRef.current) return;
      const next = { ...active, end: minuteAt(event.clientY, dragColumnRef.current) };
      dragRef.current = next;
      setDrag(next);
    };
    const handleUp = () => {
      const active = dragRef.current;
      if (!active) return;
      suppressClick.current = true;
      const start = Math.min(active.start, active.end); const end = Math.max(active.start, active.end) + 30;
      const keys = [`${type}:${active.date.getDay()}`];
      const startTime = timeLabel(Math.min(start, 1410)); const endTime = end >= 1440 ? "23:59" : timeLabel(end);
      if (keys.some((key) => (schedule[key] || []).some((slot) => startTime < slot.endTime && endTime > slot.startTime))) {
        setNotice("That selection overlaps an existing available block.");
      } else {
        setSchedule((current) => keys.reduce((next, key) => ({
          ...next,
          [key]: [...(current[key] || []), { startTime, endTime }].sort((a, b) => a.startTime.localeCompare(b.startTime))
        }), current));
        setScheduleDirty(true);
      }
      dragRef.current = null;
      dragColumnRef.current = null;
      setDrag(null);
      window.setTimeout(() => { suppressClick.current = false; }, 0);
    };
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [schedule, type]);
  const updateSlot = (date, index, changes) => {
    const key = `${type}:${date.getDay()}`;
    const currentSlots = schedule[key] || [];
    const nextSlots = currentSlots.map((slot, i) => i === index ? { ...slot, ...changes } : slot);
    const updated = nextSlots[index];
    if (!updated || !isValidTime(updated.startTime) || !isValidTime(updated.endTime) || updated.startTime >= updated.endTime) {
      setEditError("Enter a valid start and end time. End time must be later than start time.");
      return false;
    }
    if (nextSlots.some((slot, i) => i !== index && updated.startTime < slot.endTime && updated.endTime > slot.startTime)) {
      setEditError("This time overlaps another available block.");
      return false;
    }
    setSchedule((current) => ({ ...current, [key]: nextSlots }));
    setScheduleDirty(true);
    setEditError("");
    return true;
  };
  const removeSlot = (date, index) => {
    const key = `${type}:${date.getDay()}`;
    setSchedule((current) => ({ ...current, [key]: (current[key] || []).filter((_, i) => i !== index) }));
    setScheduleDirty(true);
  };
  const save = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true); setNotice("");
    try {
      const token = localStorage.getItem("token");
      const slots = days.flatMap((date) => {
        const daySlots = schedule[`${type}:${date.getDay()}`] || [];
        return daySlots.length ? daySlots.map((slot) => ({ date: dayKey(date), ...slot })) : [{ date: dayKey(date), startTime: "", endTime: "" }];
      });
      // Save only the selected consultation service. The API preserves other
      // services, including any existing patient bookings in their schedules.
      await axios.put(`${API}/profile/doctor/service-slots`, { consultationType: type, slots }, { headers: { Authorization: `Bearer ${token}` } });
      const { data: profileResponse } = await axios.get(`${API}/profile/doctor`, { headers: { Authorization: `Bearer ${token}` } });
      const persistedDoctor = profileResponse.doctor;
      const persistedSchedules = Array.isArray(persistedDoctor?.serviceSlotSchedules)
        ? persistedDoctor.serviceSlotSchedules
        : [];
      setProfile((current) => ({ ...current, ...persistedDoctor, serviceSlotSchedules: persistedSchedules }));
      const doctorKey = profile?.id || profile?._id;
      if (doctorKey) localStorage.setItem(`doctorServiceSlotLegacyCleanup:${doctorKey}`, "done");
      setScheduleDirty(false);
      const savedCount = persistedSchedules.filter((slot) => isValidTime(slot.startTime) && isValidTime(slot.endTime) && slot.startTime < slot.endTime).length;
      setNotice(savedCount ? `Availability saved and verified: ${savedCount} time blocks are stored.` : "Save completed, but the profile returned no time blocks. Please try again.");
    } catch (error) {
      if (!recoverDoctorSession(error)) setNotice(error.response?.data?.message || `Unable to save availability: ${error.message || "request failed"}`);
    }
    finally { savingRef.current = false; setSaving(false); }
  };
  useEffect(() => {
    if (!scheduleDirty || !profile) return undefined;
    const timer = window.setTimeout(() => { save(); }, 700);
    return () => window.clearTimeout(timer);
  }, [scheduleDirty, schedule, profile]);
  const isBooked = (date, slot) => appointments.some((appointment) => dayKey(new Date(appointment.appointmentDate)) === dayKey(date) && appointment.appointmentTime === slot.startTime);

  return <main className="service-slots-page">
    <header className="service-slots-page-header"><div><button className="service-back" onClick={() => navigate("/doctor-dashboard")}><ArrowLeft size={17} />Dashboard</button><p className="service-eyebrow">DOCTOR WORKSPACE</p><h1>Service Slots</h1><p>Choose the hours you want to accept appointments. Patients can book only the availability blocks you add.</p></div><button className="service-save-top" onClick={save} disabled={saving}>{saving ? <Loader2 size={17} className="service-spin" /> : <Save size={17} />}{saving ? "Saving…" : "Save availability"}</button></header>
    <section className="service-panel">
      <div className="service-type-cards">{TYPES.map(({ id, label, Icon }) => <button className={`service-type-card ${type === id ? "selected" : ""}`} key={id} onClick={() => setType(id)}><span><Icon size={28} /></span><strong>{label}</strong><small>{profile?.availableServices?.includes(id) || !profile?.availableServices?.length ? "Enabled" : "Not enabled"}</small></button>)}</div>
      <nav className="service-type-tabs">{TYPES.map(({ id, label }) => <button key={id} className={type === id ? "active" : ""} onClick={() => setType(id)}>{label}</button>)}</nav>
      <div className="service-tools"><div className="service-legend"><span><i />{selectedType.label} (available)</span><span><i className="service-booked-dot" />Patient booking</span></div><div className="service-actions"><button className="service-reset" onClick={() => { setSchedule((current) => { const next = { ...current }; days.forEach((date) => { next[`${type}:${date.getDay()}`] = []; }); return next; }); setScheduleDirty(true); }}>Clear week</button></div></div>
      <section className="service-saved-summary" aria-live="polite"><header><div><h2>Saved availability</h2><p>These service times are stored and available for patient booking.</p></div><strong>{savedAvailability.length} saved block{savedAvailability.length === 1 ? "" : "s"}</strong></header>{savedAvailability.length ? <ul>{savedAvailability.map(({ service, day, slot }, index) => <li key={`${service.id}-${day}-${slot.startTime}-${index}`}><span className={`service-summary-mark ${service.id}`} /><strong>{service.label}</strong><span>{day}</span><time>{formatClock(slot.startTime)} to {formatClock(slot.endTime)}</time></li>)}</ul> : <p className="service-summary-empty">No saved availability yet. Add time blocks and save to make them bookable.</p>}</section>
      <p className="service-instructions">Select a consultation service, then drag across a day to add availability for that service only. Hover over a block to see its time. Click a block to edit it; use the trash icon to remove it.</p>
      <div className="service-week-nav"><button aria-label="Previous week" onClick={() => setWeekStart((current) => { const next = new Date(current); next.setDate(next.getDate() - 7); return next; })}><ChevronLeft size={18} /></button><strong>{days[0].toLocaleDateString(undefined, { day: "numeric", month: "short" })} – {days[6].toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</strong><button aria-label="Next week" onClick={() => setWeekStart((current) => { const next = new Date(current); next.setDate(next.getDate() + 7); return next; })}><ChevronRight size={18} /></button></div>
      <div className="service-grid-scroll"><div className="service-grid"><div className="service-grid-head"><span />{days.map((date) => <div key={dayKey(date)} className={isPastDay(date) ? "service-past-day" : ""} style={isPastDay(date) ? { opacity: 0.45 } : undefined}>{date.toLocaleDateString(undefined, { weekday: "short" })}</div>)}</div><div className="service-grid-body"><div className="service-time-rail">{Array.from({ length: 25 }, (_, index) => <span key={index}>{`${String(index).padStart(2, "0")}:00`}</span>)}</div>{days.map((date) => <div className={`service-day-column ${isPastDay(date) ? "service-past-day" : ""}`} key={dayKey(date)} style={isPastDay(date) ? { opacity: 0.45, cursor: "not-allowed" } : undefined} onPointerDown={(event) => onPointerDown(event, date)}>{Array.from({ length: 24 }, (_, index) => <i key={index} />)}{getSlots(date).filter((slot) => isValidTime(slot.startTime) && isValidTime(slot.endTime) && slot.startTime < slot.endTime).map((slot, index) => { const start = toMinutes(slot.startTime); const end = toMinutes(slot.endTime); const booked = isBooked(date, slot); return <div className={`service-event ${booked ? "booked" : ""}`} key={`${slot.startTime}-${index}`} style={{ top: `${start / 1440 * 100}%`, height: `${Math.max(2.1, (end - start) / 1440 * 100)}%` }} title={`${slot.startTime}–${slot.endTime} · ${selectedType.label}`} onClick={() => { if (!suppressClick.current && !booked) { setEditError(""); setEditing({ date, index, ...slot }); } }}><span className="service-event-copy"><b>{slot.startTime} – {slot.endTime}</b><small>{selectedType.label}</small></span>{booked ? <em>Booked</em> : <button className="service-event-delete" title="Remove availability" aria-label="Remove availability" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); removeSlot(date, index); }}><Trash2 size={14} /></button>}</div>; })}{drag && dayKey(drag.date) === dayKey(date) && <div className="service-drag-preview" style={{ top: `${Math.min(drag.start, drag.end) / 1440 * 100}%`, height: `${Math.max(2.1, Math.abs(drag.end - drag.start) / 1440 * 100)}%` }} />}</div>)}</div></div></div>
      <footer className="service-footer"><span role="status">{notice}</span><button onClick={save} disabled={saving}>{saving ? <Loader2 size={16} className="service-spin" /> : <Save size={16} />}{saving ? "Saving…" : "Save weekly availability"}</button></footer>
    </section>
    {editing && <div className="service-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setEditing(null); setEditError(""); } }}><section className="service-edit-modal" role="dialog" aria-modal="true" aria-labelledby="service-edit-title"><button className="service-modal-close" onClick={() => { setEditing(null); setEditError(""); }}>×</button><p className="service-eyebrow">EDIT AVAILABLE TIME</p><h2 id="service-edit-title">{editing.date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h2><label>Start time<input type="time" value={editing.startTime} onChange={(event) => { setEditError(""); setEditing((current) => ({ ...current, startTime: event.target.value })); }} /></label><label>End time<input type="time" value={editing.endTime} onChange={(event) => { setEditError(""); setEditing((current) => ({ ...current, endTime: event.target.value })); }} /></label>{editError && <p className="service-edit-error" role="alert">{editError}</p>}<div><button onClick={() => { if (updateSlot(editing.date, editing.index, { startTime: editing.startTime, endTime: editing.endTime })) setEditing(null); }}>Save time</button></div></section></div>}
  </main>;
}
