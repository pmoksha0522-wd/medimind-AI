import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import {
  Calendar,
  CheckCircle,
  Clock,
  AlertCircle,
  X,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Save,
} from "lucide-react";
import DatePicker, { getTodayString } from "../components/DatePicker";
import "../styles/doctor-dashboard.css";

const API_URL = "http://localhost:5000/api/appointments";

export default function DoctorAppointmentDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [calendarAppointments, setCalendarAppointments] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpReason, setFollowUpReason] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [stats, setStats] = useState({});
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [scheduleAppointments, setScheduleAppointments] = useState([]);
  const [scheduleAvailability, setScheduleAvailability] = useState([]);
  const [scheduleSlots, setScheduleSlots] = useState([]);
  const [scheduleBlocked, setScheduleBlocked] = useState(false);
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [scheduleNotice, setScheduleNotice] = useState("");

  const dateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const calendarCells = (() => {
    const first = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const cells = Array(offset).fill(null);
    for (let day = 1; day <= new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate(); day += 1) {
      cells.push(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day));
    }
    return cells;
  })();

  useEffect(() => {
    if (activeTab !== "today") return;
    const startDate = dateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1));
    const endDate = dateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0));
    const token = localStorage.getItem("token");
    axios.get(`${API_URL}/doctor/schedule`, { params: { startDate, endDate }, headers: { Authorization: `Bearer ${token}` } })
      .then(({ data }) => {
        setScheduleAppointments(data.appointments || []);
        setScheduleAvailability(data.availability || []);
      })
      .catch(() => setScheduleNotice("Could not load schedule. Please refresh."));
  }, [activeTab, calendarMonth]);

  useEffect(() => {
    const override = scheduleAvailability.find((entry) => dateKey(new Date(entry.date)) === selectedCalendarDate);
    if (override) {
      setScheduleBlocked(override.isAvailable === false);
      setScheduleSlots((override.timeSlots || []).map((slot) => ({ startTime: slot.startTime, endTime: slot.endTime, isBooked: slot.isBooked })));
      return;
    }
    const day = scheduleAppointments.filter((item) => dateKey(new Date(item.appointmentDate)) === selectedCalendarDate);
    const bookings = new Map(day.map((item) => [item.appointmentTime, true]));
    const doctor = user || {};
    const duration = Number(doctor.consultationDuration) || 30;
    const toMinutes = (time) => { const [h, m] = String(time || "").split(":").map(Number); return h * 60 + m; };
    const format = (value) => `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
    const slots = [];
    [[doctor.morningSessionEnabled !== false, doctor.morningStart || "09:00", doctor.morningEnd || "12:00"], [doctor.eveningSessionEnabled !== false, doctor.eveningStart || "16:00", doctor.eveningEnd || "20:00"]].forEach(([enabled, start, end]) => {
      if (!enabled) return;
      for (let minute = toMinutes(start); minute + duration <= toMinutes(end); minute += duration) {
        const startTime = format(minute);
        slots.push({ startTime, endTime: format(minute + duration), isBooked: bookings.has(startTime) });
      }
    });
    setScheduleSlots(slots);
    setScheduleBlocked(false);
  }, [selectedCalendarDate, scheduleAvailability, scheduleAppointments, user]);

  const dayAppointments = scheduleAppointments.filter((item) => dateKey(new Date(item.appointmentDate)) === selectedCalendarDate);
  const saveDoctorSchedule = async () => {
    setScheduleSaving(true);
    setScheduleNotice("");
    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(`${API_URL}/doctor/schedule`, { date: selectedCalendarDate, blocked: scheduleBlocked, timeSlots: scheduleSlots, consultationType: "clinic" }, { headers: { Authorization: `Bearer ${token}` } });
      setScheduleAvailability((current) => [...current.filter((entry) => dateKey(new Date(entry.date)) !== selectedCalendarDate), ...(response.data.availability || [])]);
      setScheduleNotice("Schedule saved. Patient booking slots are updated.");
    } catch (error) {
      setScheduleNotice(error.response?.data?.message || "Could not save schedule.");
    } finally {
      setScheduleSaving(false);
    }
  };

  const addScheduleSlot = () => {
    const last = scheduleSlots[scheduleSlots.length - 1];
    const start = last?.endTime || "09:00";
    const [hours, minutes] = start.split(":").map(Number);
    const endMinute = hours * 60 + minutes + (Number(user?.consultationDuration) || 30);
    if (endMinute >= 1440) return;
    const end = `${String(Math.floor(endMinute / 60)).padStart(2, "0")}:${String(endMinute % 60).padStart(2, "0")}`;
    setScheduleSlots((current) => [...current, { startTime: start, endTime: end, isBooked: false }].sort((a, b) => a.startTime.localeCompare(b.startTime)));
  };

  useEffect(() => {
    fetchDoctorAppointments();
  }, []);

  const fetchDoctorAppointments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/dashboard/doctor`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        setStats(response.data.stats);
        setAppointments(response.data.pendingRequests || []);
        setCalendarAppointments(response.data.calendarAppointments || response.data.todayAppointments || []);
        setFollowUps(response.data.followUpsNeeded || []);
      }
    } catch (error) {
      console.error("Error fetching appointments:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetails = async (appointmentId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/${appointmentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        setSelectedAppointment(response.data.appointment);
        setDoctorNotes("");
        setFollowUpDate("");
        setFollowUpReason("");
        setShowDetails(true);
      }
    } catch (error) {
      console.error("Error fetching appointment details:", error);
    }
  };

  const handleUpdateStatus = async (appointmentId, status, rejectionReason = "") => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `${API_URL}/${appointmentId}/status`,
        { status, rejectionReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`Appointment ${status} successfully!`);
      fetchDoctorAppointments();
      setShowDetails(false);
    } catch (error) {
      console.error("Error updating status:", error);
      alert("Failed to update status");
    }
  };

  const handleAddNotes = async (appointmentId) => {
    if (!doctorNotes.trim()) {
      alert("Please add a note");
      return;
    }

    try {
      setSavingNotes(true);
      const token = localStorage.getItem("token");
      const payload = {
        note: doctorNotes,
        followUpRequired: Boolean(followUpDate),
        followUpDate: followUpDate || null,
        followUpReason: followUpReason || null,
      };

      const response = await axios.post(
        `${API_URL}/${appointmentId}/doctor-notes`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        alert("Notes added successfully!");
        setSelectedAppointment(response.data.appointment);
        setDoctorNotes("");
        setFollowUpDate("");
        setFollowUpReason("");
      }
    } catch (error) {
      console.error("Error adding notes:", error);
      alert("Failed to add notes");
    } finally {
      setSavingNotes(false);
    }
  };

  const handleGenerateVideoLink = async (appointmentId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${API_URL}/${appointmentId}/video-link`,
        { provider: "google-meet" },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        alert("Video link generated: " + response.data.videoLink);
      }
    } catch (error) {
      console.error("Error generating video link:", error);
      alert("Failed to generate video link");
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: "#fbbf24",
      confirmed: "#10b981",
      completed: "#3b82f6",
      cancelled: "#ef4444",
      rejected: "#ef4444",
    };
    return colors[status] || "#6b7280";
  };

  if (loading) {
    return (
      <div className="mm-doc-dashboard">
        <div className="mm-doc-loading">
          <Loader2 size={32} className="mm-spin" />
          <p>Loading your appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mm-doc-dashboard">
      <div className="mm-doc-container">
        {/* Header */}
        <div className="mm-doc-header">
          <div>
            <h1>Doctor Dashboard</h1>
            <p>Manage patient appointments and consultations</p>
          </div>
          <button
            className="mm-doc-refresh-btn"
            onClick={fetchDoctorAppointments}
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {/* Stats Cards */}
        <div className="mm-doc-stats-grid">
          <div className="mm-doc-stat-card">
            <div className="mm-doc-stat-icon" style={{ backgroundColor: "rgba(16, 185, 129, 0.1)" }}>
              <Calendar size={20} style={{ color: "#10b981" }} />
            </div>
            <div>
              <p className="mm-doc-stat-label">Total Appointments</p>
              <h3>{stats.total || 0}</h3>
            </div>
          </div>

          <div className="mm-doc-stat-card">
            <div className="mm-doc-stat-icon" style={{ backgroundColor: "rgba(251, 191, 36, 0.1)" }}>
              <AlertCircle size={20} style={{ color: "#fbbf24" }} />
            </div>
            <div>
              <p className="mm-doc-stat-label">Pending</p>
              <h3>{stats.pending || 0}</h3>
            </div>
          </div>

          <div className="mm-doc-stat-card">
            <div className="mm-doc-stat-icon" style={{ backgroundColor: "rgba(59, 130, 246, 0.1)" }}>
              <CheckCircle size={20} style={{ color: "#3b82f6" }} />
            </div>
            <div>
              <p className="mm-doc-stat-label">Completed</p>
              <h3>{stats.completed || 0}</h3>
            </div>
          </div>

          <div className="mm-doc-stat-card">
            <div className="mm-doc-stat-icon" style={{ backgroundColor: "rgba(239, 68, 68, 0.1)" }}>
              <X size={20} style={{ color: "#ef4444" }} />
            </div>
            <div>
              <p className="mm-doc-stat-label">Cancelled</p>
              <h3>{stats.cancelled || 0}</h3>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mm-doc-tabs">
          <button
            className={`mm-doc-tab ${activeTab === "pending" ? "active" : ""}`}
            onClick={() => setActiveTab("pending")}
          >
            Pending Requests
          </button>
          <button
            className={`mm-doc-tab ${activeTab === "today" ? "active" : ""}`}
            onClick={() => setActiveTab("today")}
          >
            Appointment Calendar
          </button>
          <button
            className={`mm-doc-tab ${activeTab === "followups" ? "active" : ""}`}
            onClick={() => setActiveTab("followups")}
          >
            Follow-ups
          </button>
        </div>

        {/* Appointments List */}
        <div className="mm-doc-list">
          {activeTab === "today" ? (
            <div className="mm-doc-schedule">
              <div className="mm-doc-schedule-calendar">
                <header className="mm-doc-schedule-header">
                  <div><span className="mm-doc-schedule-eyebrow">YOUR AVAILABILITY</span><h2>{calendarMonth.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h2><p>Select a date to review bookings and edit patient availability.</p></div>
                  <div className="mm-doc-month-nav"><button type="button" aria-label="Previous month" onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}><ChevronLeft size={18} /></button><button type="button" onClick={() => { const now = new Date(); setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedCalendarDate(dateKey(now)); }}>Today</button><button type="button" aria-label="Next month" onClick={() => setCalendarMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}><ChevronRight size={18} /></button></div>
                </header>
                <div className="mm-doc-month-grid">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span className="mm-doc-weekday" key={day}>{day}</span>)}
                  {calendarCells.map((date, index) => {
                    if (!date) return <span className="mm-doc-month-blank" key={`blank-${index}`} />;
                    const key = dateKey(date);
                    const items = scheduleAppointments.filter((item) => dateKey(new Date(item.appointmentDate)) === key);
                    const override = scheduleAvailability.find((entry) => dateKey(new Date(entry.date)) === key);
                    return <button type="button" key={key} className={`mm-doc-month-day ${selectedCalendarDate === key ? "selected" : ""} ${override?.isAvailable === false ? "blocked" : ""}`} onClick={() => setSelectedCalendarDate(key)} aria-pressed={selectedCalendarDate === key}><span>{date.getDate()}</span>{items.length > 0 && <small>{items.length} booking{items.length === 1 ? "" : "s"}</small>}{override?.isAvailable === false && <small>Unavailable</small>}</button>;
                  })}
                </div>
                <div className="mm-doc-schedule-legend"><span><i className="booking-dot" />Patient booking</span><span><i className="blocked-dot" />Unavailable</span></div>
              </div>
              <aside className="mm-doc-day-editor">
                <div className="mm-doc-day-editor-title"><div><span className="mm-doc-schedule-eyebrow">DAY PLAN</span><h3>{new Date(`${selectedCalendarDate}T00:00:00`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h3></div><Calendar size={20} /></div>
                <label className="mm-doc-block-toggle"><span><strong>Close this day</strong><small>Patients cannot book this date</small></span><input type="checkbox" checked={scheduleBlocked} onChange={(event) => setScheduleBlocked(event.target.checked)} /></label>
                <div className="mm-doc-day-bookings"><h4>Appointments <span>{dayAppointments.length}</span></h4>{dayAppointments.length ? dayAppointments.map((item) => <button type="button" key={item._id} onClick={() => handleViewDetails(item._id)}><time>{item.appointmentTime}</time><span><strong>{item.patientDetails?.name || item.patient?.name || "Patient"}</strong><small>{item.status}</small></span></button>) : <p>No patient bookings on this date.</p>}</div>
                <div className="mm-doc-edit-slots"><div className="mm-doc-edit-slots-head"><h4>Bookable times</h4><button type="button" onClick={addScheduleSlot} disabled={scheduleBlocked}><Plus size={15} />Add slot</button></div>
                  {scheduleSlots.length ? scheduleSlots.map((slot, index) => <div className={`mm-doc-edit-slot ${slot.isBooked ? "booked" : ""}`} key={`${slot.startTime}-${index}`}><input aria-label="Slot start time" type="time" value={slot.startTime} disabled={slot.isBooked || scheduleBlocked} onChange={(event) => setScheduleSlots((current) => current.map((item, i) => i === index ? { ...item, startTime: event.target.value } : item))} /><span>to</span><input aria-label="Slot end time" type="time" value={slot.endTime} disabled={slot.isBooked || scheduleBlocked} onChange={(event) => setScheduleSlots((current) => current.map((item, i) => i === index ? { ...item, endTime: event.target.value } : item))} />{slot.isBooked ? <small>Booked</small> : <button type="button" aria-label={`Remove ${slot.startTime} slot`} onClick={() => setScheduleSlots((current) => current.filter((_, i) => i !== index))}><X size={15} /></button>}</div>) : <p className="mm-doc-no-slots">No slots set for this date.</p>}
                </div>
                {scheduleNotice && <p className="mm-doc-schedule-notice" role="status">{scheduleNotice}</p>}
                <button className="mm-doc-save-schedule" type="button" onClick={saveDoctorSchedule} disabled={scheduleSaving}>{scheduleSaving ? <Loader2 size={16} className="mm-spin" /> : <Save size={16} />}{scheduleSaving ? "Saving…" : "Save day schedule"}</button>
              </aside>
            </div>
          ) : (
            <div>
              {(() => {
                const visibleAppointments = activeTab === "followups" ? followUps : appointments;
                return visibleAppointments.length === 0 ? (
                  <div className="mm-doc-empty"><Calendar size={48} /><h3>No appointments</h3><p>{activeTab === "followups" ? "No follow-ups to schedule" : "Your pending appointment requests will appear here"}</p></div>
                ) : visibleAppointments.map((appointment) => (
                  <div key={appointment._id} className="mm-doc-card">
                    <div className="mm-doc-card-header"><div className="mm-doc-patient-info"><div className="mm-doc-patient-avatar"><span>{(appointment.patient?.name || appointment.patientDetails?.name || "P")[0]}</span></div><div><h4>{appointment.patient?.name || appointment.patientDetails?.name || "Patient"}</h4><p>{appointment.patientDetails?.age ? appointment.patientDetails.age + " years old" : ""}</p></div></div><div className="mm-doc-status" style={{color:getStatusColor(appointment.status)}}><span>{(appointment.status || "pending").toUpperCase()}</span></div></div>
                    <div className="mm-doc-card-details"><div className="mm-doc-detail-item"><Calendar size={16}/><span>{new Date(appointment.appointmentDate).toLocaleDateString()}</span></div><div className="mm-doc-detail-item"><Clock size={16}/><span>{appointment.appointmentTime}</span></div><div className="mm-doc-detail-item"><span className="mm-doc-service">{appointment.reason}</span></div></div>
                    <div className="mm-doc-card-actions"><button className="mm-doc-action-btn mm-doc-action-view" onClick={() => handleViewDetails(appointment._id)}><Eye size={14}/>View Details</button>{activeTab === "pending" && appointment.status === "pending" && <><button className="mm-doc-action-btn mm-doc-action-approve" onClick={() => handleUpdateStatus(appointment._id, "confirmed")}><CheckCheck size={14}/>Approve</button><button className="mm-doc-action-btn mm-doc-action-reject" onClick={() => {const reason=prompt("Rejection reason:");if(reason)handleUpdateStatus(appointment._id,"rejected",reason);}}><X size={14}/>Reject</button></>}</div>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {showDetails && selectedAppointment && (
        <div className="mm-doc-modal-overlay" onClick={() => setShowDetails(false)}>
          <div className="mm-doc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mm-doc-modal-header">
              <h2>Appointment Details</h2>
              <button
                className="mm-doc-modal-close"
                onClick={() => setShowDetails(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="mm-doc-modal-body">
              {/* Patient Information */}
              <div className="mm-doc-modal-section">
                <h3>Patient Information</h3>
                <div className="mm-doc-modal-grid">
                  <div>
                    <p className="mm-doc-modal-label">Name</p>
                    <p className="mm-doc-modal-value">
                      {selectedAppointment.patientDetails.name}
                    </p>
                  </div>
                  <div>
                    <p className="mm-doc-modal-label">Age</p>
                    <p className="mm-doc-modal-value">
                      {selectedAppointment.patientDetails.age} years
                    </p>
                  </div>
                  <div>
                    <p className="mm-doc-modal-label">Gender</p>
                    <p className="mm-doc-modal-value">
                      {selectedAppointment.patientDetails.gender}
                    </p>
                  </div>
                  <div>
                    <p className="mm-doc-modal-label">Phone</p>
                    <p className="mm-doc-modal-value">
                      {selectedAppointment.patientDetails.phone}
                    </p>
                  </div>
                </div>
              </div>

              {/* Appointment Details */}
              <div className="mm-doc-modal-section">
                <h3>Appointment Details</h3>
                <div className="mm-doc-modal-grid">
                  <div>
                    <p className="mm-doc-modal-label">Date</p>
                    <p className="mm-doc-modal-value">
                      {new Date(selectedAppointment.appointmentDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="mm-doc-modal-label">Time</p>
                    <p className="mm-doc-modal-value">
                      {selectedAppointment.appointmentTime}
                    </p>
                  </div>
                  <div>
                    <p className="mm-doc-modal-label">Type</p>
                    <p className="mm-doc-modal-value">
                      {selectedAppointment.consultationType.toUpperCase()}
                    </p>
                  </div>
                  <div>
                    <p className="mm-doc-modal-label">Reason</p>
                    <p className="mm-doc-modal-value">
                      {selectedAppointment.reason}
                    </p>
                  </div>
                </div>
              </div>

              {/* Medical Details */}
              <div className="mm-doc-modal-section">
                <h3>Medical Details</h3>
                <div>
                  <p className="mm-doc-modal-label">Symptoms</p>
                  <p className="mm-doc-modal-value">
                    {selectedAppointment.symptoms}
                  </p>
                </div>
                <div style={{ marginTop: "12px" }}>
                  <p className="mm-doc-modal-label">Medical History</p>
                  <p className="mm-doc-modal-value">
                    {selectedAppointment.patientDetails.medicalHistory || "Not provided"}
                  </p>
                </div>
              </div>

              {/* Doctor Notes Section */}
              <div className="mm-doc-modal-section mm-doc-notes-section">
                <h3>Add Doctor Notes & Follow-up</h3>
                <textarea
                  className="mm-doc-textarea"
                  placeholder="Add notes about this appointment..."
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  rows={4}
                />

                <div className="mm-doc-followup-inputs">
                  <div>
                    <label
                      className="mm-doc-modal-label"
                      htmlFor="doc-followup-date"
                    >
                      Schedule Follow-up?
                    </label>
                    <DatePicker
                      id="doc-followup-date"
                      value={followUpDate}
                      onChange={setFollowUpDate}
                      min={getTodayString()}
                      placeholder="DD/MM/YYYY"
                      ariaLabel="Follow-up date"
                    />
                  </div>
                  <div>
                    <label className="mm-doc-modal-label">Follow-up Reason</label>
                    <input
                      type="text"
                      className="mm-doc-input"
                      placeholder="e.g., Progress check, Test results..."
                      value={followUpReason}
                      onChange={(e) => setFollowUpReason(e.target.value)}
                    />
                  </div>
                </div>

                <button
                  className="mm-doc-add-notes-btn"
                  onClick={() => handleAddNotes(selectedAppointment._id)}
                  disabled={savingNotes}
                >
                  {savingNotes ? (
                    <>
                      <Loader2 size={14} className="mm-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <FileText size={14} />
                      Save Notes
                    </>
                  )}
                </button>
              </div>

              {/* Existing Notes */}
              {selectedAppointment.followUpNotes.length > 0 && (
                <div className="mm-doc-modal-section">
                  <h3>Previous Notes</h3>
                  {selectedAppointment.followUpNotes.map((note, idx) => (
                    <div key={idx} className="mm-doc-note">
                      <p className="mm-doc-note-text">{note.note}</p>
                      <p className="mm-doc-note-date">
                        {new Date(note.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mm-doc-modal-footer">
              {selectedAppointment.status === "pending" && (
                <>
                  <button
                    className="mm-doc-modal-btn mm-doc-modal-btn-approve"
                    onClick={() => handleUpdateStatus(selectedAppointment._id, "confirmed")}
                  >
                    Approve
                  </button>
                  <button
                    className="mm-doc-modal-btn mm-doc-modal-btn-reject"
                    onClick={() => {
                      const reason = prompt("Rejection reason:");
                      if (reason) {
                        handleUpdateStatus(selectedAppointment._id, "rejected", reason);
                      }
                    }}
                  >
                    Reject
                  </button>
                </>
              )}
              <button
                className="mm-doc-modal-btn mm-doc-modal-btn-secondary"
                onClick={() => setShowDetails(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
