import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  FileText,
  Search,
  Upload,
  Loader,
  AlertCircle,
  Download,
  Eye,
  Trash2,
  Filter,
  Plus,
  Calendar,
  User
} from "lucide-react";
import "../styles/doctor-medical-reports.css";

export default function DoctorMedicalReports() {
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [uploadLoading, setUploadLoading] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [observations, setObservations] = useState("");
  const [showUploadForm, setShowUploadForm] = useState(false);

  useEffect(() => {
    fetchReports();
  }, []);

  useEffect(() => {
    filterReports();
  }, [reports, searchTerm]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        "http://localhost:5000/api/reports",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (response.data.success) {
        // Filter for doctor view (all reports from all patients)
        setReports(response.data.reports || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load reports");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openReportFile = async (report) => {
    try {
      const response = await axios.get(
        `http://localhost:5000/api/reports/${report._id}/file`,
        {
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
          responseType: "blob"
        }
      );
      const fileUrl = URL.createObjectURL(response.data);
      window.open(fileUrl, "_blank", "noopener,noreferrer");
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60000);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to open this report file");
    }
  };

  const filterReports = () => {
    let filtered = reports;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(report =>
        report.reportType?.toLowerCase().includes(term) ||
        report.patient?.name?.toLowerCase().includes(term) ||
        report.patient?.email?.toLowerCase().includes(term) ||
        report.description?.toLowerCase().includes(term) ||
        report.title?.toLowerCase().includes(term)
      );
    }

    setFilteredReports(filtered);
  };

  const handleAddObservations = async () => {
    if (!observations.trim()) {
      alert("Please enter observations");
      return;
    }

    try {
      setUploadLoading(true);
      const response = await axios.put(
        `http://localhost:5000/api/reports/${selectedReport._id}`,
        { observations },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (response.data.success) {
        fetchReports();
        setShowModal(false);
        setSelectedReport(null);
        setObservations("");
        alert("Observations added successfully");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update report");
    } finally {
      setUploadLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="doctor-reports-container">
        <div className="reports-loading">
          <Loader size={40} className="spinner" />
          <p>Loading medical reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="doctor-reports-container">
      {/* Page Header */}
      <div className="page-heading">
        <div>
          <h1>Medical Reports</h1>
          <p className="muted">Review and manage patient medical reports</p>
        </div>
      </div>

      {error && (
        <div className="reports-error">
          <AlertCircle size={20} />
          <p>{error}</p>
        </div>
      )}

      {/* Search and Filter Bar */}
      <div className="search-filter-bar">
        <div className="search-bar">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search by report type, patient, or diagnosis..."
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
      </div>

      {/* Reports List */}
      {filteredReports.length === 0 ? (
        <div className="reports-empty">
          <FileText size={48} />
          <h2>No Medical Reports Found</h2>
          <p>
            {searchTerm
              ? "No reports match your search criteria"
              : "No medical reports available"}
          </p>
        </div>
      ) : (
        <div className="reports-list">
          {filteredReports.map((report) => (
            <div
              key={report._id}
              className="report-card"
              onClick={() => {
                setSelectedReport(report);
                setShowModal(true);
              }}
            >
              <div className="report-card-header">
                <div className="report-icon">
                  <FileText size={24} />
                </div>
                <div className="report-title">
                  <h4>{report.title || report.reportType || "Medical Report"}</h4>
                  <p className="report-date">
                    <Calendar size={14} />
                    {new Date(report.reportDate || report.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>

              <div className="report-card-content">
                <div className="patient-info-compact">
                  <User size={16} />
                  <span>{report.patient?.name || "Unknown Patient"}</span>
                </div>
                {report.description && (
                  <p className="diagnosis-preview">{report.description.substring(0, 80)}{report.description.length > 80 ? "…" : ""}</p>
                )}
              </div>

              <div className="report-card-footer">
                {report.observations ? (
                  <span className="has-observations">✓ Has observations</span>
                ) : (
                  <span className="no-observations">No observations yet</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {showModal && selectedReport && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Medical Report Details</h2>
              <button className="close-btn" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              {/* Report Header */}
              <div className="detail-section header-section">
                <div className="report-header">
                  <div className="report-type-badge">
                    <FileText size={20} />
                    {selectedReport.reportType}
                  </div>
                  <div className="report-date-badge">
                    <Calendar size={16} />
                    {new Date(selectedReport.reportDate || selectedReport.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>

              {/* Patient Information */}
              <div className="detail-section">
                <h3>Patient Information</h3>
                <div className="patient-detail">
                  <div className="avatar">
                    {selectedReport.patient?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <p className="patient-name">{selectedReport.patient?.name || "Unknown"}</p>
                    <p className="patient-email">{selectedReport.patient?.email}</p>
                  </div>
                </div>
              </div>

              {/* Diagnosis */}
              {selectedReport.description && (
                <div className="detail-section">
                  <h3>Report Description</h3>
                  <div className="diagnosis-box">
                    {selectedReport.description}
                  </div>
                </div>
              )}

              {/* Observations */}
              <div className="detail-section">
                <h3>Doctor Observations</h3>
                {selectedReport.observations ? (
                  <div className="observations-box">
                    {selectedReport.observations}
                  </div>
                ) : (
                  <p className="no-data">No observations added yet</p>
                )}
              </div>

              {/* Add Observations Form */}
              <div className="detail-section">
                <h3>Add/Update Observations</h3>
                <textarea
                  className="observations-input"
                  placeholder="Enter your clinical observations, treatment recommendations, etc."
                  value={observations}
                  onChange={(e) => setObservations(e.target.value)}
                  rows={5}
                />
              </div>

              {/* File Information */}
              {selectedReport.fileUrl && (
                <div className="detail-section">
                  <h3>Attached File</h3>
                  <div className="file-info">
                    <FileText size={18} />
                    <div>
                      <p className="file-name">{selectedReport.fileName || "Report File"}</p>
                      <p className="file-size">
                        Size: {((selectedReport.fileSize || 0) / 1024).toFixed(2)} KB
                      </p>
                    </div>
                    <button type="button" className="btn-secondary" onClick={() => openReportFile(selectedReport)}>
                      <Eye size={16} /> Open report
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button
                className="btn-secondary"
                onClick={() => setShowModal(false)}
              >
                Close
              </button>
              <button
                className="btn-primary"
                onClick={handleAddObservations}
                disabled={uploadLoading || !observations.trim()}
              >
                {uploadLoading ? "Saving..." : "Save Observations"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
