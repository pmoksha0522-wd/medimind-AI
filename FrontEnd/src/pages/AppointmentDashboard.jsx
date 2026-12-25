import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useLocation } from "react-router-dom";
import axios from "axios";
import {
  Calendar,
  CheckCircle,
  Clock,
  AlertCircle,
  Home,
  MapPin,
  Phone,
  X,
  Eye,
  Send,
  Video,
  Loader2,
  RefreshCw,
} from "lucide-react";
import "../styles/appointment-dashboard.css";

const API_URL = "http://localhost:5000/api/appointments";

const CONSULTATION_TYPE_LABELS = {
  video: "Video Call Consultation",
  phone: "Phone Call Consultation",
  "home-visit": "Home Visit Consultation",
  clinic: "Clinic Consultation",
  "in-person": "In-Person Consultation",
};

const formatConsultationType = (type) => {
  const key = String(type || "").toLowerCase();
  return CONSULTATION_TYPE_LABELS[key] || type || "Consultation";
};

const isVideoType = (type) => String(type || "").toLowerCase() === "video";

const renderConsultationIcon = (type) => {
  const key = String(type || "").toLowerCase();
  if (key === "video") return <Video size={16} />;
  if (key === "phone") return <Phone size={16} />;
  if (key === "home-visit") return <Home size={16} />;
  return <MapPin size={16} />;
};

export default function AppointmentDashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("upcoming");
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [stats, setStats] = useState({});

  useEffect(() => {
    fetchAppointmentData();
  }, []);

  useEffect(() => {
    const appointmentId = location.state?.appointmentId;
    if (appointmentId) handleViewDetails(appointmentId);
  }, [location.state?.appointmentId]);

  const fetchAppointmentData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/dashboard/patient`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.data.success) {
        setStats(response.data.stats);
        setAppointments(response.data.upcomingAppointments);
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
        setShowDetails(true);
      }
    } catch (error) {
      console.error("Error fetching appointment details:", error);
    }
  };

  const handleSendReminder = async (appointmentId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.post(
        `${API_URL}/${appointmentId}/send-reminder`,
        { reminderType: "both" },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Reminder sent successfully!");
    } catch (error) {
      console.error("Error sending reminder:", error);
      alert("Failed to send reminder");
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `${API_URL}/${appointmentId}/cancel`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Appointment cancelled successfully!");
      fetchAppointmentData();
      setShowDetails(false);
    } catch (error) {
      console.error("Error cancelling appointment:", error);
      alert("Failed to cancel appointment");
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

  const getStatusIcon = (status) => {
    const icons = {
      pending: <Clock size={16} />,
      confirmed: <CheckCircle size={16} />,
      completed: <CheckCircle size={16} />,
      cancelled: <X size={16} />,
      rejected: <AlertCircle size={16} />,
    };
    return icons[status] || null;
  };

  if (loading) {
    return (
      <div className="mm-apt-dashboard">
        <div className="mm-apt-loading">
          <Loader2 size={32} className="mm-spin" />
          <p>Loading your appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mm-apt-dashboard">
      <div className="mm-apt-container">
        {/* Header */}
        <div className="mm-apt-header">
          <div>
            <h1>My Appointments</h1>
            <p>Manage your healthcare appointments in one place</p>
          </div>
          <button
            className="mm-apt-refresh-btn"
            onClick={fetchAppointmentData}
            title="Refresh"
          >
            <RefreshCw size={18} />
          </button>
        </div>

        {/* Stats Cards */}
        <div className="mm-apt-stats-grid">
          <div className="mm-apt-stat-card">
            <div className="mm-apt-stat-icon" style={{ backgroundColor: "rgba(16, 185, 129, 0.1)" }}>
              <Calendar size={20} style={{ color: "#10b981" }} />
            </div>
            <div>
              <p className="mm-apt-stat-label">Total Appointments</p>
              <h3>{stats.total || 0}</h3>
            </div>
          </div>

          <div className="mm-apt-stat-card">
            <div className="mm-apt-stat-icon" style={{ backgroundColor: "rgba(251, 191, 36, 0.1)" }}>
              <Clock size={20} style={{ color: "#fbbf24" }} />
            </div>
            <div>
              <p className="mm-apt-stat-label">Pending</p>
              <h3>{stats.pending || 0}</h3>
            </div>
          </div>

          <div className="mm-apt-stat-card">
            <div className="mm-apt-stat-icon" style={{ backgroundColor: "rgba(59, 130, 246, 0.1)" }}>
              <CheckCircle size={20} style={{ color: "#3b82f6" }} />
            </div>
            <div>
              <p className="mm-apt-stat-label">Confirmed</p>
              <h3>{stats.confirmed || 0}</h3>
            </div>
          </div>

          <div className="mm-apt-stat-card">
            <div className="mm-apt-stat-icon" style={{ backgroundColor: "rgba(239, 68, 68, 0.1)" }}>
              <X size={20} style={{ color: "#ef4444" }} />
            </div>
            <div>
              <p className="mm-apt-stat-label">Cancelled</p>
              <h3>{stats.cancelled || 0}</h3>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mm-apt-tabs">
          <button
            className={`mm-apt-tab ${activeTab === "upcoming" ? "active" : ""}`}
            onClick={() => setActiveTab("upcoming")}
          >
            Upcoming
          </button>
          <button
            className={`mm-apt-tab ${activeTab === "past" ? "active" : ""}`}
            onClick={() => setActiveTab("past")}
          >
            Past
          </button>
          <button
            className={`mm-apt-tab ${activeTab === "followups" ? "active" : ""}`}
            onClick={() => setActiveTab("followups")}
          >
            Follow-ups
          </button>
        </div>

        {/* Appointments List */}
        <div className="mm-apt-list">
          {appointments.length === 0 ? (
            <div className="mm-apt-empty">
              <Calendar size={48} />
              <h3>No appointments yet</h3>
              <p>Book your first appointment to get started</p>
            </div>
          ) : (
            appointments.map((appointment) => (
              <div key={appointment._id} className="mm-apt-card">
                <div className="mm-apt-card-header">
                  <div className="mm-apt-doctor-info">
                    <div className="mm-apt-doctor-avatar">
                      {appointment.doctor.profilePhoto ? (
                        <img src={appointment.doctor.profilePhoto} alt="Doctor" />
                      ) : (
                        <span>Dr. {appointment.doctor.name[0]}</span>
                      )}
                    </div>
                    <div>
                      <h4>Dr. {appointment.doctor.name}</h4>
                      <p>{appointment.doctor.specialization}</p>
                    </div>
                  </div>
                  <div
                    className="mm-apt-status"
                    style={{ color: getStatusColor(appointment.status) }}
                  >
                    <span className="mm-apt-status-icon">
                      {getStatusIcon(appointment.status)}
                    </span>
                    <span>{appointment.status.toUpperCase()}</span>
                  </div>
                </div>

                <div className="mm-apt-card-details">
                  <div className="mm-apt-detail-item">
                    <Calendar size={16} />
                    <span>
                      {new Date(appointment.appointmentDate).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mm-apt-detail-item">
                    <Clock size={16} />
                    <span>{appointment.appointmentTime}</span>
                  </div>
                  <div className="mm-apt-detail-item">
                    <span className="mm-apt-service">
                      {appointment.consultationService}
                    </span>
                  </div>
                  <div className="mm-apt-detail-item">
                    {renderConsultationIcon(appointment.consultationType)}
                    <span className="mm-apt-service">
                      {formatConsultationType(appointment.consultationType)}
                    </span>
                    {isVideoType(appointment.consultationType) && (
                      <span className="mm-apt-video-badge">Video Call</span>
                    )}
                  </div>
                </div>

                <div className="mm-apt-card-actions">
                  <button
                    className="mm-apt-action-btn mm-apt-action-view"
                    onClick={() => handleViewDetails(appointment._id)}
                  >
                    <Eye size={14} />
                    View Details
                  </button>
                  {appointment.status === "confirmed" && (
                    <>
                      <button
                        className="mm-apt-action-btn mm-apt-action-reminder"
                        onClick={() => handleSendReminder(appointment._id)}
                      >
                        <Send size={14} />
                        Send Reminder
                      </button>
                    </>
                  )}
                  {!["completed", "cancelled", "rejected"].includes(appointment.status) && (
                    <button
                      className="mm-apt-action-btn mm-apt-action-cancel"
                      onClick={() => handleCancelAppointment(appointment._id)}
                    >
                      <X size={14} />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {showDetails && selectedAppointment && (
        <div className="mm-apt-modal-overlay" onClick={() => setShowDetails(false)}>
          <div className="mm-apt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="mm-apt-modal-header">
              <h2>Appointment Details</h2>
              <button
                className="mm-apt-modal-close"
                onClick={() => setShowDetails(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="mm-apt-modal-body">
              <div className="mm-apt-modal-section">
                <h3>Doctor Information</h3>
                <div className="mm-apt-modal-grid">
                  <div>
                    <p className="mm-apt-modal-label">Name</p>
                    <p className="mm-apt-modal-value">
                      Dr. {selectedAppointment.doctor.name}
                    </p>
                  </div>
                  <div>
                    <p className="mm-apt-modal-label">Specialization</p>
                    <p className="mm-apt-modal-value">
                      {selectedAppointment.doctor.specialization}
                    </p>
                  </div>
                  <div>
                    <p className="mm-apt-modal-label">Experience</p>
                    <p className="mm-apt-modal-value">
                      {selectedAppointment.doctor.experience} years
                    </p>
                  </div>
                </div>
              </div>

              <div className="mm-apt-modal-section">
                <h3>Appointment Details</h3>
                <div className="mm-apt-modal-grid">
                  <div>
                    <p className="mm-apt-modal-label">Date</p>
                    <p className="mm-apt-modal-value">
                      {new Date(selectedAppointment.appointmentDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="mm-apt-modal-label">Time</p>
                    <p className="mm-apt-modal-value">
                      {selectedAppointment.appointmentTime}
                    </p>
                  </div>
                  <div>
                    <p className="mm-apt-modal-label">Type</p>
                    <p className="mm-apt-modal-value">
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        {selectedAppointment.consultationType &&
                          renderConsultationIcon(selectedAppointment.consultationType)}
                        {formatConsultationType(selectedAppointment.consultationType)}
                      </span>
                      {isVideoType(selectedAppointment.consultationType) && (
                        <span className="mm-apt-video-badge">Video Call</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="mm-apt-modal-label">Status</p>
                    <p className="mm-apt-modal-value">
                      {String(selectedAppointment.status || "").toUpperCase()}
                    </p>
                  </div>
                </div>
                {isVideoType(selectedAppointment.consultationType) && (
                  <div className="mm-apt-video-notice">
                    <Video size={16} />
                    <span>
                      Video Call Consultation appointment. Secure joining details
                      will be shared once available; no video link is generated
                      here.
                    </span>
                  </div>
                )}
              </div>

              <div className="mm-apt-modal-section">
                <h3>Patient Details</h3>
                <div className="mm-apt-modal-grid">
                  <div>
                    <p className="mm-apt-modal-label">Booked For</p>
                    <p className="mm-apt-modal-value">
                      {selectedAppointment.bookingFor === "someone-else"
                        ? "Someone Else"
                        : "Myself"}
                    </p>
                  </div>
                  <div>
                    <p className="mm-apt-modal-label">Patient Name</p>
                    <p className="mm-apt-modal-value">
                      {selectedAppointment.patientDetails?.name ||
                        selectedAppointment.patient?.name ||
                        "—"}
                    </p>
                  </div>
                  <div>
                    <p className="mm-apt-modal-label">Age</p>
                    <p className="mm-apt-modal-value">
                      {selectedAppointment.patientDetails?.age ?? "—"}
                    </p>
                  </div>
                  <div>
                    <p className="mm-apt-modal-label">Mobile</p>
                    <p className="mm-apt-modal-value">
                      {selectedAppointment.patientDetails?.phone || "—"}
                    </p>
                  </div>
                  {selectedAppointment.bookingFor === "someone-else" && (
                    <div>
                      <p className="mm-apt-modal-label">Relationship</p>
                      <p className="mm-apt-modal-value">
                        {selectedAppointment.patientDetails?.relationship || "—"}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {selectedAppointment.followUpNotes?.length > 0 && (
                <div className="mm-apt-modal-section">
                  <h3>Doctor Notes</h3>
                  {selectedAppointment.followUpNotes.map((note, idx) => (
                    <div key={idx} className="mm-apt-note">
                      <p className="mm-apt-note-text">{note.note}</p>
                      <p className="mm-apt-note-date">
                        {new Date(note.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {selectedAppointment.followUpRequired && (
                <div className="mm-apt-modal-section mm-apt-followup-section">
                  <h3>Follow-up Required</h3>
                  <div className="mm-apt-modal-grid">
                    <div>
                      <p className="mm-apt-modal-label">Follow-up Date</p>
                      <p className="mm-apt-modal-value">
                        {new Date(selectedAppointment.followUpDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div>
                      <p className="mm-apt-modal-label">Reason</p>
                      <p className="mm-apt-modal-value">
                        {selectedAppointment.followUpReason || "Not specified"}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="mm-apt-modal-footer">
              <button
                className="mm-apt-modal-btn mm-apt-modal-btn-primary"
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
