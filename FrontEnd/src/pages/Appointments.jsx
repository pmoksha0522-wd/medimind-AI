import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
  AlertCircle
} from "lucide-react";
import "../styles/Appointments.css";

export default function Appointments() {
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all"); // all, pending, confirmed, completed

  useEffect(() => {
    fetchAppointments();
  }, [filter]);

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
        setAppointments(response.data.appointments || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load appointments");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "pending":
        return <span className="apt-badge apt-badge-pending">Pending</span>;
      case "confirmed":
        return <span className="apt-badge apt-badge-confirmed">Confirmed</span>;
      case "completed":
        return <span className="apt-badge apt-badge-completed">Completed</span>;
      case "cancelled":
        return <span className="apt-badge apt-badge-cancelled">Cancelled</span>;
      case "rejected":
        return <span className="apt-badge apt-badge-rejected">Rejected</span>;
      default:
        return <span className="apt-badge">{status}</span>;
    }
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

  if (loading) {
    return (
      <div className="apt-container">
        <div className="apt-loading">
          <Loader size={40} className="spinner" />
          <p>Loading appointments...</p>
        </div>
      </div>
    );
  }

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
                  <p><strong>Type:</strong> {appointment.consultationType.toUpperCase()}</p>
                  <p><strong>Reason:</strong> {appointment.reason}</p>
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

                <div className="apt-section">
                  <h3>Location</h3>
                  <p>
                    <MapPin size={14} />
                    {appointment.location.city}, {appointment.location.state}
                  </p>
                  {appointment.location.areaOrPincode && (
                    <p>PIN: {appointment.location.areaOrPincode}</p>
                  )}
                </div>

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
                  onClick={() => navigate(`/appointment/${appointment._id}`)}
                >
                  View Details
                </button>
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