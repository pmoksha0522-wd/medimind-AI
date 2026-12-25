import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  Clock4,
  Search,
  Loader,
  AlertCircle,
  Phone,
  Mail,
  MapPin,
  X,
  Eye,
  Trash2,
  Filter,
  FileText,
  MessageSquare,
  CheckCheck
} from "lucide-react";
import { DateRangePicker, parseDateString } from "../components/DatePicker";
import "../styles/doctor-appointments.css";

const API_URL = "http://localhost:5000/api";

export default function DoctorAppointments() {
  const navigate = useNavigate();
  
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
  
  // Doctor Notes State
  const [doctorNotes, setDoctorNotes] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      setLoading(true);
      setError(null);
      const token = localStorage.getItem("token");

      const response = await axios.get(`${API_URL}/appointments/doctor/appointments`, {
        headers: { Authorization: `Bearer ${token}` }
      });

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
      // Current: today and confirmed
      else if (aptDate.getTime() === today.getTime() && apt.status === "confirmed") {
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
    if (searchTerm.trim()) {
      const term = searchTerm.trim().toLocaleLowerCase().replace(/\s+/g, " ");
      filtered = filtered.filter((apt) => {
        const patientNames = [apt.patient?.name, apt.patientDetails?.name]
          .filter(Boolean)
          .map((name) => String(name).toLocaleLowerCase().replace(/\s+/g, " "));
        return patientNames.some((name) => name.includes(term));
      });
    }

    // Filter by date range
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

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter(apt => apt.status === statusFilter);
    }

    // Filter by consultation type
    if (typeFilter !== "all") {
      filtered = filtered.filter(apt => apt.consultationType === typeFilter);
    }

    return filtered;
  };

  // Handle Status Change
  const handleStatusChange = async (appointmentId, newStatus, rejectionReason = "") => {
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

  // Handle Save Doctor Notes
  const handleSaveDoctorNotes = async () => {
    if (!selectedAppointment || !doctorNotes.trim()) {
      setError("Please enter notes before saving");
      return;
    }

    try {
      setSavingNotes(true);
      const token = localStorage.getItem("token");

      const response = await axios.post(
        `${API_URL}/appointments/${selectedAppointment._id}/doctor-notes`,
        { note: doctorNotes },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        setSuccess("Notes saved successfully");
        // Update selected appointment with new notes
        setSelectedAppointment({
          ...selectedAppointment,
          doctorNotes: doctorNotes
        });
        // Update all appointments list
        setAllAppointments(allAppointments.map(apt =>
          apt._id === selectedAppointment._id
            ? { ...apt, doctorNotes: doctorNotes }
            : apt
        ));
        setDoctorNotes("");
        setTimeout(() => setSuccess(null), 3000);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save notes");
      console.error(err);
    } finally {
      setSavingNotes(false);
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

  if (loading) {
    return (
      <div className="doctor-appointments-container">
        <div className="apt-loading">
          <Loader size={40} className="spinner" />
          <p>Loading appointments...</p>
        </div>
      </div>
    );
  }

  const { current, upcoming, past } = classifyAppointments();
  
  const displayAppointments = 
    activeTab === "current"
      ? filterAppointments(current)
      : activeTab === "upcoming"
      ? filterAppointments(upcoming)
      : filterAppointments(past);

  return (
    <div className="doctor-appointments-container">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <h1>Appointment Management</h1>
          <p className="muted">Manage your patient appointments</p>
        </div>
      </div>

      {error && (
        <div className="apt-error">
          <AlertCircle size={20} />
          <span>{error}</span>
          <button onClick={() => setError(null)}>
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
            id="doc-legacy-date-range"
            value={{ from: startDate, to: endDate }}
            requireBoth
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
            <option value="phone">Phone</option>
            <option value="clinic">Clinic</option>
            <option value="home-visit">Home Visit</option>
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
                  {appointment.patient?.name?.charAt(0).toUpperCase() || "P"}
                </div>
                <div className="patient-info">
                  <h4>{appointment.patient?.name || "Patient"}</h4>
                  <p className="apt-reason">{appointment.reason || "General consultation"}</p>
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
                  <Phone size={14} />
                  <span>{appointment.consultationType}</span>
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
              {/* Status Badge */}
              <div className="detail-section status-section">
                {getStatusBadge(selectedAppointment.status)}
              </div>

              {/* Patient Info */}
              <div className="detail-section">
                <h3>Patient Information</h3>
                <div className="patient-detail">
                  <div className="patient-avatar-large">
                    {selectedAppointment.patient?.name?.charAt(0).toUpperCase() || "P"}
                  </div>
                  <div className="patient-details">
                    <p><strong>{selectedAppointment.patient?.name || "Unknown Patient"}</strong></p>
                    <div className="contact-info">
                      <span>
                        <Mail size={14} /> {selectedAppointment.patient?.email || "N/A"}
                      </span>
                      <span>
                        <Phone size={14} /> {selectedAppointment.patient?.phone || "N/A"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Appointment Details */}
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
                    <p>{selectedAppointment.consultationType || "General"}</p>
                  </div>
                  <div>
                    <label>Fee</label>
                    <p>₹{selectedAppointment.consultationFee || "N/A"}</p>
                  </div>
                </div>
              </div>

              {/* Reason */}
              <div className="detail-section">
                <h3>Reason for Consultation</h3>
                <p>{selectedAppointment.reason || "No reason provided"}</p>
              </div>

              {/* Location */}
              {selectedAppointment.location && (
                <div className="detail-section">
                  <h3>Location</h3>
                  <div className="location-info">
                    <MapPin size={16} />
                    <div>
                      <p>{selectedAppointment.location.city}, {selectedAppointment.location.state}</p>
                      {selectedAppointment.location.areaOrPincode && (
                        <p className="muted">PIN: {selectedAppointment.location.areaOrPincode}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Doctor Notes */}
              {selectedAppointment.doctorNotes && (
                <div className="detail-section">
                  <h3>Doctor Notes</h3>
                  <div className="notes-box">
                    {selectedAppointment.doctorNotes}
                  </div>
                </div>
              )}

              {/* Add/Edit Doctor Notes */}
              {(selectedAppointment.status === "confirmed" || selectedAppointment.status === "completed") && (
                <div className="detail-section">
                  <h3>Add Doctor Notes</h3>
                  <textarea
                    className="doctor-notes-input"
                    placeholder="Add clinical notes, diagnosis, treatment plan, follow-up recommendations, etc..."
                    value={doctorNotes}
                    onChange={(e) => setDoctorNotes(e.target.value)}
                    rows={5}
                  />
                </div>
              )}
            </div>

            {/* Modal Actions */}
            {selectedAppointment.status === "pending" && (
              <div className="modal-footer">
                <button
                  className="btn-secondary"
                  onClick={() => handleStatusChange(selectedAppointment._id, "rejected")}
                  disabled={actionLoading}
                >
                  Reject
                </button>
                <button
                  className="btn-primary"
                  onClick={() => handleStatusChange(selectedAppointment._id, "confirmed")}
                  disabled={actionLoading}
                >
                  {actionLoading ? "Processing..." : "Accept"}
                </button>
              </div>
            )}

            {selectedAppointment.status === "confirmed" && (
              <div className="modal-footer">
                {doctorNotes && (
                  <button
                    className="btn-primary"
                    onClick={handleSaveDoctorNotes}
                    disabled={savingNotes || !doctorNotes.trim()}
                    style={{ flex: 1 }}
                  >
                    <FileText size={16} />
                    {savingNotes ? "Saving..." : "Submit Notes"}
                  </button>
                )}
                <button
                  className="btn-secondary"
                  onClick={() => handleStatusChange(selectedAppointment._id, "cancelled")}
                  disabled={actionLoading}
                >
                  Cancel
                </button>
                <button
                  className="btn-primary"
                  onClick={() => handleStatusChange(selectedAppointment._id, "completed")}
                  disabled={actionLoading}
                >
                  {actionLoading ? "Processing..." : "Mark Complete"}
                </button>
              </div>
            )}

            {(selectedAppointment.status === "completed" || selectedAppointment.status === "cancelled" || selectedAppointment.status === "rejected") && doctorNotes && (
              <div className="modal-footer">
                <button
                  className="btn-primary"
                  onClick={handleSaveDoctorNotes}
                  disabled={savingNotes || !doctorNotes.trim()}
                  style={{ flex: 1 }}
                >
                  <FileText size={16} />
                  {savingNotes ? "Saving..." : "Update Notes"}
                </button>
              </div>
            )}

            <button
              className="btn-secondary"
              style={{ width: "100%" }}
              onClick={() => {
                setShowModal(false);
                setDoctorNotes("");
              }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
