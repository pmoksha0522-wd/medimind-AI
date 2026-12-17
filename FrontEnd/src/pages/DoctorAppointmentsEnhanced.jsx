import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Calendar, Clock, User, CheckCircle, XCircle, Clock4,
  Search, Loader, AlertCircle, Phone, Mail, MapPin,
  X, Eye, Filter, Trash2, Video, Home
} from "lucide-react";
import { DateRangePicker, parseDateString } from "../components/DatePicker";
import "../styles/doctor-appointments-enhanced.css";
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
  return CONSULTATION_TYPE_LABELS[key] || type || "N/A";
};

const getPatientName = (appointment) =>
  appointment?.patientDetails?.name || appointment?.patient?.name || "Unknown";

const isVideoAppointment = (appointment) =>
  String(appointment?.consultationType || "").toLowerCase() === "video";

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

const formatReasons = (appointment, fallback = "N/A") => {
  const list = getReasonList(appointment);
  return list.length ? list.join(", ") : fallback;
};

const renderConsultationIcon = (appointment) => {
  const key = String(appointment?.consultationType || "").toLowerCase();
  if (key === "video") return <Video size={14} />;
  if (key === "phone") return <Phone size={14} />;
  if (key === "home-visit") return <Home size={14} />;
  return <MapPin size={14} />;
};

export default function DoctorAppointmentsEnhanced() {
  // Data States
  const [allAppointments, setAllAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  // Filter States
  const [searchTerm, setSearchTerm] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");

  // UI States
  const [activeTab, setActiveTab] = useState("current");
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      
      const response = await axios.get(
        `${API_URL}/appointments/doctor/appointments`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setAllAppointments(response.data.appointments || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load appointments");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Classification Logic
  const classifyAppointments = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const now = new Date();

    const current = [];
    const upcoming = [];
    const past = [];

    allAppointments.forEach(apt => {
      const aptDate = new Date(apt.appointmentDate);
      aptDate.setHours(0, 0, 0, 0);

      // Past: completed, cancelled, rejected, or date has passed
      if (
        apt.status === "completed" ||
        apt.status === "cancelled" ||
        apt.status === "rejected" ||
        aptDate < today
      ) {
        past.push(apt);
      }
<<<<<<< HEAD
      // Current includes any request needing the doctor's attention, even when
      // its appointment date is in the future. Confirmed appointments are
      // current on their scheduled day and upcoming before that day.
      else if (
        apt.status === "pending" ||
        (aptDate.getTime() === today.getTime() && apt.status === "confirmed")
      ) {
=======
      // Current: today and confirmed
      else if (aptDate.getTime() === today.getTime() && apt.status === "confirmed") {
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        current.push(apt);
      }
      // Upcoming: future date and confirmed
      else if (aptDate > today && apt.status === "confirmed") {
        upcoming.push(apt);
      }
    });

    return { current, upcoming, past };
  };

  // Filter Logic
  const filterAppointments = (appointments) => {
    let filtered = appointments;

    // Search by patient name
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(apt =>
        apt.patient?.name?.toLowerCase().includes(term)
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter(apt => apt.status === statusFilter);
    }

    // Filter by consultation type
    if (typeFilter !== "all") {
      filtered = filtered.filter(apt => apt.consultationType === typeFilter);
    }

    // Filter by date range
    if (startDate) {
      const start = parseDateString(startDate);
      if (start) {
        start.setHours(0, 0, 0, 0);
        filtered = filtered.filter(apt => {
          const aptDate = new Date(apt.appointmentDate);
          aptDate.setHours(0, 0, 0, 0);
          return aptDate >= start;
        });
      }
    }

    if (endDate) {
      const end = parseDateString(endDate);
      if (end) {
        end.setHours(23, 59, 59, 999);
        filtered = filtered.filter(apt => {
          const aptDate = new Date(apt.appointmentDate);
          return aptDate <= end;
        });
      }
    }

    return filtered;
  };

  const { current, upcoming, past } = classifyAppointments();
  
  const getTabData = () => {
    const baseData = {
      current: current,
      upcoming: upcoming,
      past: past
    };
    return filterAppointments(baseData[activeTab] || []);
  };

  const filteredAppointments = getTabData();

  const handleStatusChange = async (appointmentId, newStatus, reason = "") => {
    if (!window.confirm(`Are you sure you want to ${newStatus} this appointment?`)) {
      return;
    }

    try {
      setActionLoading(true);
      const token = localStorage.getItem("token");

      const response = await axios.put(
        `${API_URL}/appointments/${appointmentId}/status`,
        { status: newStatus, reason },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setSuccess(`Appointment ${newStatus} successfully`);
        fetchAppointments();
        setShowModal(false);
        setSelectedAppointment(null);
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update appointment");
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: { class: "badge-pending", text: "Pending", icon: Clock4 },
      confirmed: { class: "badge-confirmed", text: "Confirmed", icon: CheckCircle },
      completed: { class: "badge-completed", text: "Completed", icon: CheckCircle },
      cancelled: { class: "badge-cancelled", text: "Cancelled", icon: XCircle },
      rejected: { class: "badge-rejected", text: "Rejected", icon: XCircle }
    };

    const badge = badges[status] || badges.pending;
    const Icon = badge.icon;

    return (
      <span className={`apt-badge ${badge.class}`}>
        <Icon size={14} />
        {badge.text}
      </span>
    );
  };

  const clearFilters = () => {
    setSearchTerm("");
    setStartDate("");
    setEndDate("");
    setStatusFilter("all");
    setTypeFilter("all");
  };

  if (loading) {
    return (
      <div className="doctor-apts-container">
        <div className="apt-loading">
          <Loader size={40} className="spinner" />
          <p>Loading appointments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="doctor-apts-container">
      {/* Header */}
      <div className="apts-header">
        <div>
          <h1>Appointment Management</h1>
          <p className="muted">Manage and respond to patient appointments</p>
        </div>
      </div>

      {error && (
        <div className="apt-alert error">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button onClick={() => setError(null)}><X size={16} /></button>
        </div>
      )}

      {success && (
        <div className="apt-alert success">
          <CheckCircle size={20} />
          <span>{success}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="apts-controls">
        {/* Search Bar */}
        <div className="search-box">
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

        {/* Date Range Picker */}
        <DateRangePicker
          id="doc-apt-date-range"
          className="apt-date-range"
          value={{ from: startDate, to: endDate }}
          requireBoth={false}
          onApply={({ from, to }) => {
            setStartDate(from);
            setEndDate(to);
          }}
          onClear={() => {
            setStartDate("");
            setEndDate("");
          }}
          ariaLabel="Filter appointments by date range"
          placeholder="Select date range"
        />

        {/* Filter Dropdowns */}
        <div className="filters-row">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="filter-select">
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rejected">Rejected</option>
          </select>

          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="filter-select">
            <option value="all">All Types</option>
            <option value="video">Video Call Consultation</option>
            <option value="phone">Phone Call Consultation</option>
            <option value="home-visit">Home Visit Consultation</option>
            <option value="clinic">Clinic Consultation</option>
            <option value="in-person">In-Person Consultation (Legacy)</option>
          </select>

          <button className="clear-all-btn" onClick={clearFilters}>
            Clear All
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="apts-tabs">
        {[
<<<<<<< HEAD
          { id: "current", label: "Current / Pending", count: current.length },
=======
          { id: "current", label: "Current", count: current.length },
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
          { id: "upcoming", label: "Upcoming", count: upcoming.length },
          { id: "past", label: "Past", count: past.length }
        ].map(tab => (
          <button
            key={tab.id}
            className={`tab-btn ${activeTab === tab.id ? "active" : ""}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label} <span className="tab-count">{tab.count}</span>
          </button>
        ))}
      </div>

      {/* Appointments List */}
      {filteredAppointments.length === 0 ? (
        <div className="apt-empty-state">
          <Calendar size={48} />
          <h3>No Appointments Found</h3>
          <p>
            {searchTerm || startDate || endDate || statusFilter !== "all" || typeFilter !== "all"
              ? "No appointments match your filters"
              : "No appointments in this category"}
          </p>
        </div>
      ) : (
        <div className="apt-grid">
          {filteredAppointments.map((appointment) => (
            <div
              key={appointment._id}
              className={`apt-card status-${appointment.status}`}
            >
              <div className="apt-card-top">
                <div className="apt-status">
                  {getStatusBadge(appointment.status)}
                </div>
                <span className="apt-date">
                  <Calendar size={14} />
                  {new Date(appointment.appointmentDate).toLocaleDateString()}
                </span>
              </div>

              <div className="apt-card-patient">
                <div className="patient-avatar">
                  {getPatientName(appointment).charAt(0).toUpperCase() || "P"}
                </div>
                <div className="patient-info">
                  <h4>{getPatientName(appointment)}</h4>
                  <p className="apt-reason">
                    {formatReasons(appointment, "General consultation")}
                  </p>
                  {appointment.bookingFor === "someone-else" && (
                    <p className="apt-booked-by">
                      Booked by {appointment.patient?.name || "patient account"}
                    </p>
                  )}
                </div>
              </div>

              <div className="apt-card-meta">
                <div className="meta-item">
                  <Clock size={14} />
                  {appointment.appointmentTime || "N/A"}
                </div>
                <div className="meta-item">
                  {renderConsultationIcon(appointment)}
                  {formatConsultationType(appointment.consultationType)}
                  {isVideoAppointment(appointment) && (
                    <span className="apt-video-badge">Video</span>
                  )}
                </div>
              </div>

              <button
                className="apt-view-btn"
                onClick={() => {
                  setSelectedAppointment(appointment);
                  setShowModal(true);
                }}
              >
                <Eye size={16} />
                View Details
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && selectedAppointment && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Appointment Details</h2>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="modal-body">
              {/* Status */}
              <div className="modal-section status-section">
                {getStatusBadge(selectedAppointment.status)}
              </div>

              {/* Patient Info */}
              <div className="modal-section">
                <h3>Patient Information</h3>
                <div className="patient-card">
                  <div className="patient-avatar-lg">
                    {getPatientName(selectedAppointment).charAt(0).toUpperCase() || "P"}
                  </div>
                  <div>
                    <h4>
                      {getPatientName(selectedAppointment)}
                      {selectedAppointment.bookingFor === "someone-else" &&
                        selectedAppointment.patientDetails?.relationship && (
                          <span className="apt-relationship">
                            {" "}
                            • {selectedAppointment.patientDetails.relationship}
                          </span>
                        )}
                    </h4>
                    <div className="contact-links">
                      <a
                        href={`mailto:${
                          selectedAppointment.patientDetails?.email ||
                          selectedAppointment.patient?.email ||
                          ""
                        }`}
                      >
                        <Mail size={14} />{" "}
                        {selectedAppointment.patientDetails?.email ||
                          selectedAppointment.patient?.email ||
                          "N/A"}
                      </a>
                      <a
                        href={`tel:${
                          selectedAppointment.patientDetails?.phone ||
                          selectedAppointment.patient?.phone ||
                          ""
                        }`}
                      >
                        <Phone size={14} />{" "}
                        {selectedAppointment.patientDetails?.phone ||
                          selectedAppointment.patient?.phone ||
                          "N/A"}
                      </a>
                    </div>
                    {selectedAppointment.bookingFor === "someone-else" && (
                      <p className="apt-booked-by">
                        Booked under account:{" "}
                        {selectedAppointment.patient?.name || "Patient account"}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Appointment Details */}
              <div className="modal-section">
                <h3>Appointment Details</h3>
                <div className="detail-grid">
                  <div>
                    <label>Date</label>
                    <p>{new Date(selectedAppointment.appointmentDate).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <label>Time</label>
                    <p>{selectedAppointment.appointmentTime || "N/A"}</p>
                  </div>
                  <div>
                    <label>Type</label>
                    <p>
                      {formatConsultationType(selectedAppointment.consultationType)}
                      {isVideoAppointment(selectedAppointment) && (
                        <span className="apt-video-badge">Video Call</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <label>Reason</label>
                    <p>{formatReasons(selectedAppointment)}</p>
                  </div>
                </div>
                {isVideoAppointment(selectedAppointment) && (
                  <div className="apt-video-notice">
                    <Video size={16} />
                    <span>
                      Video Call Consultation appointment. Secure joining details
                      will be shared once available.
                    </span>
                  </div>
                )}
                {getReasonList(selectedAppointment).includes("Other") &&
                  selectedAppointment.symptoms && (
                    <div className="apt-video-notice apt-symptoms-note">
                      <AlertCircle size={16} />
                      <span>
                        <strong>Additional symptoms:</strong>{" "}
                        {selectedAppointment.symptoms}
                      </span>
                    </div>
                  )}
              </div>

              {/* Location */}
              {selectedAppointment.location &&
                (selectedAppointment.location.city ||
                  selectedAppointment.location.state ||
                  selectedAppointment.location.areaOrPincode ||
                  selectedAppointment.location.fullAddress) && (
                <div className="modal-section">
                  <h3>Location</h3>
                  <div className="location-box">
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

              {/* Patient Questionnaire */}
              <div className="modal-section">
                <h3>Patient Questionnaire</h3>
                <PatientQuestionnaireDetails
                  questionnaire={selectedAppointment.patientQuestionnaire}
                  appointment={selectedAppointment}
                />
              </div>

              {/* Doctor Notes */}
              {selectedAppointment.doctorNotes && (
                <div className="modal-section">
                  <h3>Doctor Notes</h3>
                  <div className="notes-display">
                    {selectedAppointment.doctorNotes}
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="modal-footer">
              <button className="btn-cancel" onClick={() => setShowModal(false)}>
                Close
              </button>

              {selectedAppointment.status === "pending" && (
                <>
                  <button
                    className="btn-reject"
                    onClick={() => handleStatusChange(selectedAppointment._id, "rejected")}
                    disabled={actionLoading}
                  >
                    Reject
                  </button>
                  <button
                    className="btn-accept"
                    onClick={() => handleStatusChange(selectedAppointment._id, "confirmed")}
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Processing..." : "Accept"}
                  </button>
                </>
              )}

              {selectedAppointment.status === "confirmed" && (
                <>
                  <button
                    className="btn-reject"
                    onClick={() => handleStatusChange(selectedAppointment._id, "cancelled")}
                    disabled={actionLoading}
                  >
                    Cancel
                  </button>
                  <button
                    className="btn-complete"
                    onClick={() => handleStatusChange(selectedAppointment._id, "completed")}
                    disabled={actionLoading}
                  >
                    {actionLoading ? "Processing..." : "Mark Complete"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
