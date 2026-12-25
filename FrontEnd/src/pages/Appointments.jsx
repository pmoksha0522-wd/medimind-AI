import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import {
  Plus,
  Calendar,
  Clock,
  MapPin,
  User,
  CheckCircle,
  Clock4,
  XCircle,
  Loader,
  AlertCircle,
  Search,
  X,
  Eye,
  Trash2,
  Filter,
  FileText,
  MessageSquare,
  CheckCheck,
  Phone,
  Mail,
  Video
} from "lucide-react";
import DatePicker, {
  DateRangePicker,
  getTodayString,
  parseDateString
} from "../components/DatePicker";
import "../styles/Appointments.css";
import PatientQuestionnaireDetails from "../components/PatientQuestionnaireDetails";

const API_URL = "http://localhost:5000/api";

const CONSULTATION_TYPE_LABELS = {
  video: "Video Call Consultation",
  "in-person": "In-Person Consultation",
  phone: "Phone Call Consultation",
  clinic: "Clinic Consultation",
  "home-visit": "Home Visit Consultation"
};

const formatConsultationType = (type) => {
  const key = String(type || "").toLowerCase();
  return CONSULTATION_TYPE_LABELS[key] || type || "General";
};

const getReasonList = (appointment) => {
  if (!appointment) return [];
  const candidates =
    appointment.reasons?.length
      ? appointment.reasons
      : appointment.patientQuestionnaire?.reasons?.length
        ? appointment.patientQuestionnaire.reasons
        : appointment.patientQuestionnaire?.basicInfo?.appointmentReasons?.length
          ? appointment.patientQuestionnaire.basicInfo.appointmentReasons
          : [
              appointment.reason ||
                appointment.patientQuestionnaire?.basicInfo?.appointmentReason ||
                ""
            ];
  return candidates.filter(Boolean);
};

const formatReasons = (appointment, fallback = "No reason provided") => {
  const list = getReasonList(appointment);
  return list.length ? list.join(", ") : fallback;
};

const getPatientDisplayName = (appointment) =>
  appointment?.patientDetails?.name || appointment?.patient?.name || "Patient";

export default function Appointments() {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Patient appointments state
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all"); // all, pending, confirmed, completed
  
  // Doctor appointments state
  const [allDoctorAppointments, setAllDoctorAppointments] = useState([]);
  const [doctorLoading, setDoctorLoading] = useState(true);
  const [doctorError, setDoctorError] = useState(null);
  
  // Doctor view filters
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("current");
  
  // Modal state
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [success, setSuccess] = useState(null);
  
  // Doctor create appointment form state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    patientDetails: {
      name: "",
      age: "",
      gender: "",
      phone: ""
    },
    reason: "",
    symptoms: "",
    appointmentDate: "",
    appointmentTime: "",
    consultationType: "phone",
    consultationFee: "",
    notes: ""
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState(null);

  useEffect(() => {
    fetchAppointments();
    // Fetch doctor appointments if user is a doctor
    if (user?.role === "doctor") {
      fetchDoctorAppointments();
    }
  }, [filter, user]);

  // PATIENT APPOINTMENTS
  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const url = filter === "all" 
        ? "http://localhost:5000/api/appointments/my-appointments"
        : `http://localhost:5000/api/appointments/my-appointments?status=${filter}`;

      const response = await axios.get(url, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`
        }
      });

      if (response.data.success) {
        const patientAppointments = response.data.appointments || [];
        // Cancelled appointments should disappear from the patient's active list.
        // Doctor and admin views keep their existing cancellation history.
        setAppointments(user?.role === "patient"
          ? patientAppointments.filter((appointment) => appointment.status !== "cancelled")
          : patientAppointments);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load appointments");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // DOCTOR APPOINTMENTS
  const fetchDoctorAppointments = async () => {
    try {
      setDoctorLoading(true);
      setDoctorError(null);
      const response = await axios.get(`${API_URL}/appointments/doctor/appointments`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      });

      if (response.data.success) {
        setAllDoctorAppointments(response.data.appointments || []);
      }
    } catch (err) {
      setDoctorError(err.response?.data?.message || "Failed to load appointments");
      console.error(err);
    } finally {
      setDoctorLoading(false);
    }
  };

  // Classification Logic for Doctor Appointments
  const classifyDoctorAppointments = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const current = [];
    const upcoming = [];
    const past = [];

    allDoctorAppointments.forEach(apt => {
      const aptDate = new Date(apt.appointmentDate);
      aptDate.setHours(0, 0, 0, 0);

      if (
        apt.status === "completed" ||
        apt.status === "cancelled" ||
        apt.status === "rejected" ||
        aptDate < today
      ) {
        past.push(apt);
      } else if (aptDate.getTime() === today.getTime() && apt.status === "confirmed") {
        current.push(apt);
      } else if (aptDate > today && apt.status === "confirmed") {
        upcoming.push(apt);
      }
    });

    return { current, upcoming, past };
  };

  // Filter Logic for Doctor Appointments
  const filterDoctorAppointments = (appointments) => {
    let filtered = appointments;

    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(apt =>
        apt.patient?.name?.toLowerCase().includes(term)
      );
    }

    if (startDate && endDate) {
      const start = parseDateString(startDate);
      const end = parseDateString(endDate);
      if (start && end) {
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);

        filtered = filtered.filter(apt => {
          const aptDate = new Date(apt.appointmentDate);
          return aptDate >= start && aptDate <= end;
        });
      }
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(apt => apt.status === statusFilter);
    }

    if (typeFilter !== "all") {
      filtered = filtered.filter(apt => apt.consultationType === typeFilter);
    }

    return filtered;
  };

  // Handle Status Change
  const handleDoctorStatusChange = async (appointmentId, newStatus, rejectionReason = "") => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem("token");

      const response = await axios.put(
        `${API_URL}/appointments/${appointmentId}/status`,
        { status: newStatus, rejectionReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setSuccess(`Appointment ${newStatus} successfully`);
        fetchDoctorAppointments();
        setShowModal(false);
        setSelectedAppointment(null);
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setDoctorError(err.response?.data?.message || "Failed to update appointment");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Create Appointment by Doctor
  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    
    // Validate form
    if (!createFormData.patientDetails.name || !createFormData.patientDetails.age || 
        !createFormData.patientDetails.gender || !createFormData.patientDetails.phone) {
      setCreateError("Please fill all patient details");
      return;
    }

    if (!createFormData.reason || !createFormData.symptoms || !createFormData.appointmentDate || !createFormData.appointmentTime) {
      setCreateError("Please fill all required appointment fields");
      return;
    }

    setCreateLoading(true);
    setCreateError(null);

    try {
      const payload = {
        patientDetails: createFormData.patientDetails,
        reason: createFormData.reason,
        symptoms: createFormData.symptoms,
        appointmentDate: createFormData.appointmentDate,
        appointmentTime: createFormData.appointmentTime,
        consultationType: createFormData.consultationType,
        consultationFee: createFormData.consultationFee || user?.consultationFee || 500,
        notes: createFormData.notes
      };

      const response = await axios.post(
        `${API_URL}/appointments/doctor/create`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (response.data.success) {
        setSuccess("Appointment created successfully!");
        setShowCreateModal(false);
        // Reset form
        setCreateFormData({
          patientDetails: { name: "", age: "", gender: "", phone: "" },
          reason: "",
          symptoms: "",
          appointmentDate: "",
          appointmentTime: "",
          consultationType: "phone",
          consultationFee: "",
          notes: ""
        });
        // Refresh appointments
        fetchDoctorAppointments();
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setCreateError(err.response?.data?.message || "Failed to create appointment");
      console.error(err);
    } finally {
      setCreateLoading(false);
    }
  };

  // Get Status Badge
  const getStatusBadge = (status) => {
    const statusConfig = {
      pending: { class: "badge-pending", text: "Pending", icon: Clock4, color: "#f59e0b" },
      confirmed: { class: "badge-confirmed", text: "Confirmed", icon: CheckCircle, color: "#10b981" },
      completed: { class: "badge-completed", text: "Completed", icon: CheckCircle, color: "#3b82f6" },
      cancelled: { class: "badge-cancelled", text: "Cancelled", icon: XCircle, color: "#ef4444" },
      rejected: { class: "badge-rejected", text: "Rejected", icon: XCircle, color: "#ef4444" }
    };

    const config = statusConfig[status] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <span className={`apt-badge ${config.class}`}>
        <Icon size={14} />
        {config.text}
      </span>
    );
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "pending":
        return <Clock4 size={18} />;
      case "confirmed":
        return <CheckCircle size={18} />;
      case "completed":
        return <CheckCircle size={18} />;
      case "cancelled":
      case "rejected":
        return <XCircle size={18} />;
      default:
        return <Clock size={18} />;
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (window.confirm("Are you sure you want to cancel this appointment?")) {
      try {
        const response = await axios.put(
          `http://localhost:5000/api/appointments/${appointmentId}/cancel`,
          {},
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`
            }
          }
        );

        if (response.data.success) {
          fetchAppointments();
        }
      } catch (err) {
        alert(err.response?.data?.message || "Failed to cancel appointment");
      }
    }
  };

  if (loading && user?.role !== "doctor") {
    return (
      <div className="apt-container">
        <div className="apt-loading">
          <Loader size={40} className="spinner" />
          <p>Loading appointments...</p>
        </div>
      </div>
    );
  }

  // DOCTOR VIEW
  if (user?.role === "doctor") {
    if (doctorLoading) {
      return (
        <div className="apt-container">
          <div className="apt-loading">
            <Loader size={40} className="spinner" />
            <p>Loading appointments...</p>
          </div>
        </div>
      );
    }

    const { current, upcoming, past } = classifyDoctorAppointments();
    const displayAppointments = 
      activeTab === "current"
        ? filterDoctorAppointments(current)
        : activeTab === "upcoming"
        ? filterDoctorAppointments(upcoming)
        : filterDoctorAppointments(past);

    return (
      <div className="apt-container">
        {/* Page Header */}
        <div className="page-heading">
          <div>
            <p className="eyebrow">HEALTHCARE MANAGEMENT</p>
            <h1>Appointment Management</h1>
            <p className="muted">Manage your patient appointments</p>
          </div>
          <button 
            className="primary-btn"
            onClick={() => setShowCreateModal(true)}
            style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
          >
            <Plus size={18} /> Create Appointment
          </button>
        </div>

        {doctorError && (
          <div className="apt-error">
            <AlertCircle size={20} />
            <span>{doctorError}</span>
            <button onClick={() => setDoctorError(null)}>
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="apt-success">
            <CheckCircle size={20} />
            <span>{success}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="apt-tabs">
          <button
            className={`apt-tab ${activeTab === "current" ? "active" : ""}`}
            onClick={() => setActiveTab("current")}
          >
            <Calendar size={18} />
            Current ({current.length})
          </button>
          <button
            className={`apt-tab ${activeTab === "upcoming" ? "active" : ""}`}
            onClick={() => setActiveTab("upcoming")}
          >
            <Clock size={18} />
            Upcoming ({upcoming.length})
          </button>
          <button
            className={`apt-tab ${activeTab === "past" ? "active" : ""}`}
            onClick={() => setActiveTab("past")}
          >
            <CheckCircle size={18} />
            Past ({past.length})
          </button>
        </div>

        {/* Filters Section */}
        <div className="filters-section">
          <div className="search-bar">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search by patient name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button className="clear-btn" onClick={() => setSearchTerm("")}>
                <X size={16} />
              </button>
            )}
          </div>

          <div className="filter-controls">
            {/* Date Range Filter */}
            <DateRangePicker
              id="apt-date-range"
              value={{ from: startDate, to: endDate }}
              requireBoth
              onApply={({ from, to }) => {
                setStartDate(from);
                setEndDate(to);
                setDoctorError(null);
              }}
              onClear={() => {
                setStartDate("");
                setEndDate("");
                setDoctorError(null);
              }}
              ariaLabel="Filter appointments by date range"
              placeholder="Select date range"
            />

            {/* Status Filter */}
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="rejected">Rejected</option>
            </select>

            {/* Type Filter */}
            <select
              className="filter-select"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
            >
              <option value="all">All Types</option>
              <option value="video">Video Call Consultation</option>
              <option value="phone">Phone Call Consultation</option>
              <option value="home-visit">Home Visit Consultation</option>
              <option value="clinic">Clinic Consultation</option>
              <option value="in-person">In-Person Consultation (Legacy)</option>
            </select>

            {/* Clear All Filters */}
            <button
              className="clear-all-btn"
              onClick={() => {
                setSearchTerm("");
                setStartDate("");
                setEndDate("");
                setStatusFilter("all");
                setTypeFilter("all");
                setDoctorError(null);
              }}
            >
              <Filter size={16} />
              Clear All
            </button>
          </div>
        </div>

        {/* Appointments List */}
        {displayAppointments.length === 0 ? (
          <div className="apt-empty">
            <Calendar size={48} />
            <h2>No Appointments</h2>
            <p>
              {searchTerm || startDate || statusFilter !== "all" || typeFilter !== "all"
                ? "No appointments match your filters"
                : `No ${activeTab} appointments scheduled`}
            </p>
          </div>
        ) : (
          <div className="apt-cards-grid">
            {displayAppointments.map((appointment) => (
              <div
                key={appointment._id}
                className={`apt-card ${appointment.status}`}
                onClick={() => {
                  setSelectedAppointment(appointment);
                  setShowModal(true);
                }}
              >
                <div className="apt-card-top">
                  <div className="apt-status-badge">{getStatusBadge(appointment.status)}</div>
                  <span className="apt-id">ID: {appointment.appointmentId}</span>
                </div>

                <div className="apt-patient-section">
                  <div className="patient-avatar">
                    {getPatientDisplayName(appointment).charAt(0).toUpperCase() || "P"}
                  </div>
                  <div className="patient-info">
                    <h4>{getPatientDisplayName(appointment)}</h4>
                    <p className="apt-reason">{formatReasons(appointment, "General consultation")}</p>
                    {appointment.bookingFor === "someone-else" && (
                      <p className="apt-booked-by">
                        Booked by {appointment.patient?.name || "Patient account"}
                      </p>
                    )}
                  </div>
                </div>

                <div className="apt-details-grid">
                  <div className="detail-item">
                    <Calendar size={14} />
                    <span>{new Date(appointment.appointmentDate).toLocaleDateString()}</span>
                  </div>
                  <div className="detail-item">
                    <Clock size={14} />
                    <span>{appointment.appointmentTime}</span>
                  </div>
                  <div className="detail-item">
                    {String(appointment.consultationType).toLowerCase() === "video" ? (
                      <Video size={14} />
                    ) : (
                      <Phone size={14} />
                    )}
                    <span>{formatConsultationType(appointment.consultationType)}</span>
                    {String(appointment.consultationType).toLowerCase() === "video" && (
                      <span className="apt-video-badge">Video</span>
                    )}
                  </div>
                </div>

                <div className="apt-card-footer">
                  <span className="click-hint">Click to view details</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Detail Modal */}
        {showModal && selectedAppointment && (
          <div className="modal-overlay" onClick={() => setShowModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h2>Appointment Details</h2>
                <button className="close-btn" onClick={() => setShowModal(false)}>
                  ✕
                </button>
              </div>

              <div className="modal-body">
                <div className="detail-section status-section">
                  {getStatusBadge(selectedAppointment.status)}
                </div>

                <div className="detail-section">
                  <h3>Patient Information</h3>
                  <div className="patient-detail">
                    <div className="patient-avatar-large">
                      {getPatientDisplayName(selectedAppointment).charAt(0).toUpperCase() || "P"}
                    </div>
                    <div className="patient-details">
                      <p>
                        <strong>{getPatientDisplayName(selectedAppointment)}</strong>
                        {selectedAppointment.bookingFor === "someone-else" &&
                          selectedAppointment.patientDetails?.relationship && (
                            <span className="muted">
                              {" "}
                              • {selectedAppointment.patientDetails.relationship}
                            </span>
                          )}
                      </p>
                      <div className="contact-info">
                        <span>
                          <Mail size={14} />{" "}
                          {selectedAppointment.patientDetails?.email ||
                            selectedAppointment.patient?.email ||
                            "N/A"}
                        </span>
                        <span>
                          <Phone size={14} />{" "}
                          {selectedAppointment.patientDetails?.phone ||
                            selectedAppointment.patient?.phone ||
                            "N/A"}
                        </span>
                      </div>
                      {selectedAppointment.bookingFor === "someone-else" && (
                        <p className="muted apt-booked-by">
                          Booked under account:{" "}
                          {selectedAppointment.patient?.name || "Patient"}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="detail-section">
                  <h3>Appointment Details</h3>
                  <div className="detail-grid">
                    <div>
                      <label>Date</label>
                      <p>{selectedAppointment.appointmentDate ? new Date(selectedAppointment.appointmentDate).toLocaleDateString() : "N/A"}</p>
                    </div>
                    <div>
                      <label>Time</label>
                      <p>{selectedAppointment.appointmentTime || "N/A"}</p>
                    </div>
                    <div>
                      <label>Type</label>
                      <p>
                        {formatConsultationType(selectedAppointment.consultationType)}
                        {String(selectedAppointment.consultationType).toLowerCase() === "video" && (
                          <span className="apt-video-badge">Video</span>
                        )}
                      </p>
                    </div>
                    <div>
                      <label>Fee</label>
                      <p>₹{selectedAppointment.consultationFee || "N/A"}</p>
                    </div>
                  </div>
                  {String(selectedAppointment.consultationType).toLowerCase() === "video" && (
                    <div className="apt-video-notice">
                      <Video size={16} />
                      <span>
                        Video Call Consultation appointment. Secure joining
                        details will be shared once available.
                      </span>
                    </div>
                  )}
                </div>

                <div className="detail-section">
                  <h3>Reason for Consultation</h3>
                  <p>{formatReasons(selectedAppointment)}</p>
                  {getReasonList(selectedAppointment).includes("Other") &&
                    selectedAppointment.symptoms && (
                      <p className="muted">
                        <strong>Symptoms:</strong> {selectedAppointment.symptoms}
                      </p>
                    )}
                </div>

                {selectedAppointment.location &&
                  (selectedAppointment.location.city ||
                    selectedAppointment.location.state ||
                    selectedAppointment.location.areaOrPincode ||
                    selectedAppointment.location.fullAddress) && (
                  <div className="detail-section">
                    <h3>Location</h3>
                    <div className="location-info">
                      <MapPin size={16} />
                      <div>
                        <p>
                          {[
                            selectedAppointment.location.fullAddress,
                            selectedAppointment.location.city,
                            selectedAppointment.location.state,
                          ]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                        {selectedAppointment.location.areaOrPincode && (
                          <p className="muted">PIN: {selectedAppointment.location.areaOrPincode}</p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                <div className="detail-section">
                  <h3>Patient Questionnaire</h3>
                  <PatientQuestionnaireDetails
                    questionnaire={selectedAppointment.patientQuestionnaire}
                    appointment={selectedAppointment}
                  />
                </div>

                {selectedAppointment.doctorNotes && (
                  <div className="detail-section">
                    <h3>Doctor Notes</h3>
                    <div className="notes-box">
                      {selectedAppointment.doctorNotes}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Actions */}
              {selectedAppointment.status === "pending" && (
                <div className="modal-footer">
                  <button
                    className="btn-secondary"
                    onClick={() => handleDoctorStatusChange(selectedAppointment._id, "rejected")}
                    disabled={actionLoading}
                  >
                    Reject
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => handleDoctorStatusChange(selectedAppointment._id, "confirmed")}
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Processing..." : "Accept"}
                  </button>
                </div>
              )}

              {selectedAppointment.status === "confirmed" && (
                <div className="modal-footer">
                  <button
                    className="btn-secondary"
                    onClick={() => handleDoctorStatusChange(selectedAppointment._id, "cancelled")}
                    disabled={actionLoading}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => handleDoctorStatusChange(selectedAppointment._id, "completed")}
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Processing..." : "Mark Complete"}
                  </button>
                </div>
              )}

              <button
                className="btn-secondary"
                style={{ width: "100%" }}
                onClick={() => setShowModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        )}

        {/* Create Appointment Modal */}
        {showCreateModal && (
          <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxHeight: "90vh", overflowY: "auto" }}>
              <div className="modal-header">
                <h2>Create Appointment</h2>
                <button className="close-btn" onClick={() => setShowCreateModal(false)}>
                  ✕
                </button>
              </div>

              {createError && (
                <div style={{ padding: "1rem", background: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", color: "#dc2626", marginBottom: "1rem" }}>
                  <AlertCircle size={16} style={{ display: "inline", marginRight: "0.5rem" }} />
                  {createError}
                </div>
              )}

              <form onSubmit={handleCreateAppointment}>
                <div className="modal-body">
                  {/* Patient Details Section */}
                  <div className="detail-section">
                    <h3>Patient Details *</h3>
                    <div className="detail-grid" style={{ gridTemplateColumns: "1fr 1fr" }}>
                      <div>
                        <label>Full Name *</label>
                        <input
                          type="text"
                          value={createFormData.patientDetails.name}
                          onChange={(e) => setCreateFormData({
                            ...createFormData,
                            patientDetails: { ...createFormData.patientDetails, name: e.target.value }
                          })}
                          placeholder="Patient name"
                          required
                        />
                      </div>
                      <div>
                        <label>Age *</label>
                        <input
                          type="number"
                          value={createFormData.patientDetails.age}
                          onChange={(e) => setCreateFormData({
                            ...createFormData,
                            patientDetails: { ...createFormData.patientDetails, age: e.target.value }
                          })}
                          placeholder="Age"
                          required
                        />
                      </div>
                      <div>
                        <label>Gender *</label>
                        <select
                          value={createFormData.patientDetails.gender}
                          onChange={(e) => setCreateFormData({
                            ...createFormData,
                            patientDetails: { ...createFormData.patientDetails, gender: e.target.value }
                          })}
                          required
                        >
                          <option value="">Select gender</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label>Phone *</label>
                        <input
                          type="tel"
                          value={createFormData.patientDetails.phone}
                          onChange={(e) => setCreateFormData({
                            ...createFormData,
                            patientDetails: { ...createFormData.patientDetails, phone: e.target.value }
                          })}
                          placeholder="Phone number"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* Appointment Details Section */}
                  <div className="detail-section">
                    <h3>Appointment Details *</h3>
                    
                    <div>
                      <label>Reason for Consultation *</label>
                      <select
                        value={createFormData.reason}
                        onChange={(e) => setCreateFormData({ ...createFormData, reason: e.target.value })}
                        required
                      >
                        <option value="">Select reason</option>
                        <option value="Fever or infection">Fever or infection</option>
                        <option value="Pain or discomfort">Pain or discomfort</option>
                        <option value="Respiratory problems">Respiratory problems</option>
                        <option value="Skin problems">Skin problems</option>
                        <option value="Heart-related concerns">Heart-related concerns</option>
                        <option value="Digestive problems">Digestive problems</option>
                        <option value="General health concerns">General health concerns</option>
                        <option value="Mental wellness">Mental wellness</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    <div>
                      <label>Symptoms *</label>
                      <textarea
                        value={createFormData.symptoms}
                        onChange={(e) => setCreateFormData({ ...createFormData, symptoms: e.target.value })}
                        placeholder="Describe patient symptoms..."
                        rows="3"
                        required
                      />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div>
                        <label htmlFor="apt-create-date">Appointment Date *</label>
                        <DatePicker
                          id="apt-create-date"
                          value={createFormData.appointmentDate}
                          onChange={(value) =>
                            setCreateFormData({
                              ...createFormData,
                              appointmentDate: value
                            })
                          }
                          min={getTodayString()}
                          placeholder="DD/MM/YYYY"
                          ariaLabel="Appointment Date"
                        />
                      </div>
                      <div>
                        <label>Appointment Time *</label>
                        <input
                          type="time"
                          value={createFormData.appointmentTime}
                          onChange={(e) => setCreateFormData({ ...createFormData, appointmentTime: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                      <div>
                        <label>Consultation Type *</label>
                        <select
                          value={createFormData.consultationType}
                          onChange={(e) => setCreateFormData({ ...createFormData, consultationType: e.target.value })}
                          required
                        >
                          <option value="video">Video Call Consultation</option>
                          <option value="phone">Phone Call Consultation</option>
                          <option value="clinic">Clinic Consultation</option>
                          <option value="home-visit">Home Visit Consultation</option>
                        </select>
                      </div>
                      <div>
                        <label>Consultation Fee (₹)</label>
                        <input
                          type="number"
                          value={createFormData.consultationFee}
                          onChange={(e) => setCreateFormData({ ...createFormData, consultationFee: e.target.value })}
                          placeholder={user?.consultationFee || 500}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Additional Notes Section */}
                  <div className="detail-section">
                    <h3>Additional Notes (Optional)</h3>
                    <textarea
                      value={createFormData.notes}
                      onChange={(e) => setCreateFormData({ ...createFormData, notes: e.target.value })}
                      placeholder="Add any additional notes..."
                      rows="3"
                    />
                  </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setShowCreateModal(false)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={createLoading}
                  >
                    {createLoading ? (
                      <>
                        <Loader size={16} className="spinner" style={{ marginRight: "0.5rem" }} />
                        Creating...
                      </>
                    ) : (
                      "Submit Appointment"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // PATIENT VIEW
  return (
    <div className="apt-container">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <p className="eyebrow">HEALTHCARE MANAGEMENT</p>
          <h1>My Appointments</h1>
          <p className="muted">View, manage, and book your doctor appointments</p>
        </div>
        <button
          className="primary-btn"
          onClick={() => navigate("/consultation-services")}
        >
          <Plus size={18} /> Book New Appointment
        </button>
      </div>

      {error && (
        <div className="apt-error">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* Filter Buttons */}
      <div className="apt-filters">
        <button
          className={`apt-filter-btn ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
        >
          All Appointments
        </button>
        <button
          className={`apt-filter-btn ${filter === "pending" ? "active" : ""}`}
          onClick={() => setFilter("pending")}
        >
          Pending
        </button>
        <button
          className={`apt-filter-btn ${filter === "confirmed" ? "active" : ""}`}
          onClick={() => setFilter("confirmed")}
        >
          Confirmed
        </button>
        <button
          className={`apt-filter-btn ${filter === "completed" ? "active" : ""}`}
          onClick={() => setFilter("completed")}
        >
          Completed
        </button>
      </div>

      {/* Appointments List */}
      {appointments.length === 0 ? (
        <div className="apt-empty">
          <Calendar size={48} />
          <h2>No Appointments</h2>
          <p>You haven't booked any appointments yet.</p>
          <button
            className="primary-btn"
            onClick={() => navigate("/consultation-services")}
          >
            <Plus size={18} /> Book Your First Appointment
          </button>
        </div>
      ) : (
        <div className="apt-list">
          {appointments.map((appointment) => (
            <div key={appointment._id} className="apt-card">
              <div className="apt-card-header">
                <div className="apt-status">
                  {getStatusIcon(appointment.status)}
                  {getStatusBadge(appointment.status)}
                </div>
                <span className="apt-id">ID: {appointment.appointmentId}</span>
              </div>

              <div className="apt-card-content">
                <div className="apt-section">
                  <h3>Service & Details</h3>
                  <p className="apt-service">{appointment.consultationService}</p>
                  <p>
                    <strong>Type:</strong>{" "}
                    {formatConsultationType(appointment.consultationType)}
                    {String(appointment.consultationType).toLowerCase() === "video" && (
                      <span className="apt-video-badge">Video</span>
                    )}
                  </p>
                  <p>
                    <strong>Booked For:</strong>{" "}
                    {appointment.bookingFor === "someone-else"
                      ? `Someone Else (${appointment.patientDetails?.name || "Patient"})`
                      : "Myself"}
                  </p>
                  <p><strong>Reason:</strong> {formatReasons(appointment, "—")}</p>
                  {getReasonList(appointment).includes("Other") &&
                    appointment.symptoms && (
                      <p><strong>Symptoms:</strong> {appointment.symptoms}</p>
                    )}
                </div>

                <div className="apt-section">
                  <h3>Doctor</h3>
                  {appointment.doctor && (
                    <>
                      <p><User size={14} /> <strong>{appointment.doctor.name}</strong></p>
                      <p>{appointment.doctor.specialization || "General Physician"}</p>
                      <p className="apt-fee">₹{appointment.consultationFee}/consultation</p>
                    </>
                  )}
                </div>

                <div className="apt-section">
                  <h3>Date & Time</h3>
                  <p>
                    <Calendar size={14} />
                    {new Date(appointment.appointmentDate).toLocaleDateString()}
                  </p>
                  <p>
                    <Clock size={14} />
                    {appointment.appointmentTime}
                  </p>
                </div>

                {appointment.location &&
                  (appointment.location.city ||
                    appointment.location.state ||
                    appointment.location.areaOrPincode ||
                    appointment.location.fullAddress) && (
                    <div className="apt-section">
                      <h3>Location</h3>
                      <p>
                        <MapPin size={14} />
                        {[
                          appointment.location.fullAddress,
                          appointment.location.city,
                          appointment.location.state,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                      {appointment.location.areaOrPincode && (
                        <p>PIN: {appointment.location.areaOrPincode}</p>
                      )}
                    </div>
                  )}

                {appointment.uploadedDocuments && appointment.uploadedDocuments.length > 0 && (
                  <div className="apt-section">
                    <h3>Documents</h3>
                    <p>{appointment.uploadedDocuments.length} file(s) uploaded</p>
                  </div>
                )}
              </div>

              <div className="apt-card-footer">
                <button
                  className="apt-btn-view"
                  onClick={() => navigate("/appointment-dashboard", { state: { appointmentId: appointment._id } })}
                >
                  View Details
                </button>
                {!appointment.patientQuestionnaire?.isCompleted &&
                  ["pending", "confirmed"].includes(appointment.status) && (
                    <button
                      className="apt-btn-questionnaire"
                      onClick={() => navigate(`/questionnaire/${appointment._id}`)}
                    >
                      Complete Questionnaire
                    </button>
                  )}
                {appointment.status === "pending" && (
                  <button
                    className="apt-btn-cancel"
                    onClick={() => handleCancelAppointment(appointment._id)}
                  >
                    Cancel Appointment
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
