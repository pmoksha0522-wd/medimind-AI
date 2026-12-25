import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Users,
  Search,
  Loader,
  AlertCircle,
  Phone,
  Mail,
  Calendar,
  FileText,
  ArrowRight
} from "lucide-react";
import "../styles/doctor-patients.css";

const formatAppointmentDate = (value) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric"
  }).format(date);
};

export default function DoctorPatients() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [filteredPatients, setFilteredPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const completedPatientCount = patients.filter((patient) => patient.completedAppointments > 0).length;

  useEffect(() => {
    fetchPatients();
  }, []);

  useEffect(() => {
    filterPatients();
  }, [patients, searchTerm]);

  const fetchPatients = async () => {
    try {
      setLoading(true);
      // Get doctor's appointments to extract unique patients
      const response = await axios.get(
        "http://localhost:5000/api/appointments/doctor/appointments",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (response.data.success) {
        // Extract unique patients from appointments
        const appointmentsData = response.data.appointments || [];
        const uniquePatients = {};

        appointmentsData.forEach(apt => {
          if (apt.patient && apt.patient._id) {
            if (!uniquePatients[apt.patient._id]) {
              uniquePatients[apt.patient._id] = {
                ...apt.patient,
                appointmentCount: 1,
                lastAppointment: apt.appointmentDate,
                completedAppointments: apt.status === "completed" ? 1 : 0
              };
            } else {
              uniquePatients[apt.patient._id].appointmentCount += 1;
              if (apt.status === "completed") {
                uniquePatients[apt.patient._id].completedAppointments += 1;
              }
              if (new Date(apt.appointmentDate) > new Date(uniquePatients[apt.patient._id].lastAppointment)) {
                uniquePatients[apt.patient._id].lastAppointment = apt.appointmentDate;
              }
            }
          }
        });

        setPatients(Object.values(uniquePatients));
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load patients");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filterPatients = () => {
    let filtered = patients;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(patient =>
        patient.name?.toLowerCase().includes(term) ||
        patient.email?.toLowerCase().includes(term) ||
        patient.phone?.includes(term)
      );
    }

    setFilteredPatients(filtered);
  };

  if (loading) {
    return (
      <div className="doctor-patients-container">
        <div className="patients-loading">
          <Loader size={40} className="spinner" />
          <p>Loading patients...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="doctor-patients-container">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <span className="records-eyebrow">CARE MANAGEMENT</span>
          <h1>Patient Records</h1>
          <p className="muted">A clear overview of patients connected to your appointments.</p>
        </div>
      </div>

      <section className="records-overview" aria-label="Patient records summary">
        <div className="records-overview-copy">
          <span className="records-overview-icon"><Users size={20} /></span>
          <div><span className="records-overview-label">Your patient list</span><strong>{patients.length} {patients.length === 1 ? "patient" : "patients"}</strong></div>
        </div>
        <div className="records-overview-divider" />
        <div className="records-overview-stat"><span>With completed visits</span><strong>{completedPatientCount}</strong></div>
        <div className="records-overview-stat"><span>Showing</span><strong>{filteredPatients.length} records</strong></div>
      </section>

      {error && (
        <div className="patients-error">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* Search Bar */}
      <div className="search-bar">
        <Search size={18} />
        <input
          aria-label="Search patient records"
          type="text"
          placeholder="Search by patient name, email, or phone..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button
            className="clear-search"
            onClick={() => setSearchTerm("")}
          >
            ✕
          </button>
        )}
      </div>

      {/* Patients List */}
      {filteredPatients.length === 0 ? (
        <div className="patients-empty">
          <Users size={48} />
          <h2>No Patients Found</h2>
          <p>
            {searchTerm
              ? "No patients match your search criteria"
              : "No patients yet"}
          </p>
        </div>
      ) : (
        <div className="patients-grid">
          {filteredPatients.map((patient) => (
            <div
              key={patient._id}
              className="patient-card"
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedPatient(patient);
                  setShowModal(true);
                }
              }}
              onClick={() => {
                setSelectedPatient(patient);
                setShowModal(true);
              }}
            >
              <div className="patient-card-header">
                <span className="patient-record-label">PATIENT RECORD</span>
              </div>

              <div className="patient-card-content">
                <div className="patient-identity">
                  <div className="patient-avatar">
                    {patient.name?.charAt(0).toUpperCase() || "P"}
                  </div>
                  <div className="patient-identity-copy">
                    <h3>{patient.name}</h3>
                    <p className="patient-email">{patient.email}</p>
                  </div>
                </div>

                <div className="patient-stats">
                  <div className="stat">
                    <span className="stat-value">{patient.appointmentCount}</span>
                    <span className="stat-label">Appointments</span>
                  </div>
                  <div className="stat">
                    <span className="stat-value">{patient.completedAppointments}</span>
                    <span className="stat-label">Completed</span>
                  </div>
                </div>

                <div className="patient-contact patient-last-appointment">
                  <Calendar size={14} />
                  <span>Last appointment: {formatAppointmentDate(patient.lastAppointment)}</span>
                </div>

                {patient.phone && (
                  <div className="patient-contact">
                    <Phone size={14} />
                    <span>{patient.phone}</span>
                  </div>
                )}

                <button className="view-details">
                  View Details
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Patient Detail Modal */}
      {showModal && selectedPatient && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Patient Profile</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              {/* Patient Info */}
              <div className="detail-section">
                <div className="patient-header">
                  <div className="patient-avatar-large">
                    {selectedPatient.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="patient-title">
                    <h3>{selectedPatient.name}</h3>
                    <p className="patient-id">ID: {selectedPatient._id?.slice(-6)}</p>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className="detail-section">
                <h4>Contact Information</h4>
                <div className="info-grid">
                  <div className="info-item">
                    <Mail size={16} />
                    <div>
                      <span className="label">Email</span>
                      <p>{selectedPatient.email}</p>
                    </div>
                  </div>
                  <div className="info-item">
                    <Phone size={16} />
                    <div>
                      <span className="label">Phone</span>
                      <p>{selectedPatient.phone || "N/A"}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Medical History */}
              <div className="detail-section">
                <h4>Medical History</h4>
                <p className="record-data-note">Visit counts are shown from appointments with this doctor.</p>
                <div className="stats-grid">
                  <div className="stat-card">
                    <Calendar size={20} />
                    <div>
                      <span className="stat-value">{selectedPatient.appointmentCount}</span>
                      <span className="stat-label">Total Appointments</span>
                    </div>
                  </div>
                  <div className="stat-card">
                    <FileText size={20} />
                    <div>
                      <span className="stat-value">{selectedPatient.completedAppointments}</span>
                      <span className="stat-label">Completed Visits</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Account Information */}
              <div className="detail-section">
                <h4>Account Information</h4>
                <div className="info-row">
                  <span className="label">Member Since</span>
                  <p>{new Date(selectedPatient.createdAt || Date.now()).toLocaleDateString()}</p>
                </div>
                <div className="info-row">
                  <span className="label">Last Visit</span>
                  <p>
                    {selectedPatient.lastAppointment
                      ? new Date(selectedPatient.lastAppointment).toLocaleDateString()
                      : "No visits yet"}
                  </p>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={() => setShowModal(false)}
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
