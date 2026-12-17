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
} from "lucide-react";
import DatePicker, { getTodayString } from "../components/DatePicker";
import "../styles/doctor-dashboard.css";

const API_URL = "http://localhost:5000/api/appointments";

export default function DoctorAppointmentDashboard() {
  const { user } = useAuth();
  const [appointments, setAppointments] = useState([]);
<<<<<<< HEAD
  const [calendarAppointments, setCalendarAppointments] = useState([]);
  const [followUps, setFollowUps] = useState([]);
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("pending");
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpReason, setFollowUpReason] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);
  const [stats, setStats] = useState({});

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
<<<<<<< HEAD
        setAppointments(response.data.pendingRequests || []);
        setCalendarAppointments(response.data.calendarAppointments || response.data.todayAppointments || []);
        setFollowUps(response.data.followUpsNeeded || []);
=======
        setAppointments(response.data.pendingRequests);
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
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
<<<<<<< HEAD
            Appointment Calendar
=======
            Today's Schedule
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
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
<<<<<<< HEAD
          {activeTab === "today" ? (
            <div className="mm-doc-calendar">
              {calendarAppointments.length === 0 ? (
                <div className="mm-doc-empty"><Calendar size={48} /><h3>No appointments scheduled</h3><p>Patient bookings will appear here with their date and time.</p></div>
              ) : (
                calendarAppointments.map((appointment) => (
                  <button type="button" key={appointment._id} className="mm-doc-calendar-event" onClick={() => handleViewDetails(appointment._id)}>
                    <span className="mm-doc-calendar-date">{new Date(appointment.appointmentDate).toLocaleDateString()}</span>
                    <span className="mm-doc-calendar-time"><Clock size={15} />{appointment.appointmentTime}</span>
                    <span className="mm-doc-calendar-patient">{appointment.patient?.name || appointment.patientDetails?.name || "Patient"}</span>
                    <span className={"mm-doc-status mm-doc-calendar-status " + (appointment.status || "pending")}>{(appointment.status || "pending").toUpperCase()}</span>
                  </button>
                ))
              )}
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
=======
          {appointments.length === 0 ? (
            <div className="mm-doc-empty">
              <Calendar size={48} />
              <h3>No appointments</h3>
              <p>Your appointment list is empty</p>
            </div>
          ) : (
            appointments.map((appointment) => (
              <div key={appointment._id} className="mm-doc-card">
                <div className="mm-doc-card-header">
                  <div className="mm-doc-patient-info">
                    <div className="mm-doc-patient-avatar">
                      <span>{appointment.patient.name[0]}</span>
                    </div>
                    <div>
                      <h4>{appointment.patient.name}</h4>
                      <p>{appointment.patientDetails.age} years old</p>
                    </div>
                  </div>
                  <div
                    className="mm-doc-status"
                    style={{ color: getStatusColor(appointment.status) }}
                  >
                    <span>{appointment.status.toUpperCase()}</span>
                  </div>
                </div>

                <div className="mm-doc-card-details">
                  <div className="mm-doc-detail-item">
                    <Calendar size={16} />
                    <span>
                      {new Date(appointment.appointmentDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mm-doc-detail-item">
                    <Clock size={16} />
                    <span>{appointment.appointmentTime}</span>
                  </div>
                  <div className="mm-doc-detail-item">
                    <span className="mm-doc-service">
                      {appointment.reason}
                    </span>
                  </div>
                </div>

                <div className="mm-doc-card-actions">
                  <button
                    className="mm-doc-action-btn mm-doc-action-view"
                    onClick={() => handleViewDetails(appointment._id)}
                  >
                    <Eye size={14} />
                    View Details
                  </button>
                  {appointment.status === "pending" && (
                    <>
                      <button
                        className="mm-doc-action-btn mm-doc-action-approve"
                        onClick={() => handleUpdateStatus(appointment._id, "confirmed")}
                      >
                        <CheckCheck size={14} />
                        Approve
                      </button>
                      <button
                        className="mm-doc-action-btn mm-doc-action-reject"
                        onClick={() => {
                          const reason = prompt("Rejection reason:");
                          if (reason) {
                            handleUpdateStatus(appointment._id, "rejected", reason);
                          }
                        }}
                      >
                        <X size={14} />
                        Reject
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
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
