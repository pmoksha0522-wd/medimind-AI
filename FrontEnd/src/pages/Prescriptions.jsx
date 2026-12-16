import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import {
  Pill, AlertCircle, Loader2, Download, Print, Calendar, 
  FileText, User, X, Filter
} from "lucide-react";
import "../styles/prescriptions.css";

const API_URL = "http://localhost:5000/api";

export default function Prescriptions() {
  const { user } = useAuth();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [filterStatus, setFilterStatus] = useState("active");

  useEffect(() => {
    fetchPrescriptions();
  }, [filterStatus]);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      
      const response = await axios.get(`${API_URL}/prescriptions/`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { status: filterStatus }
      });

      if (response.data.success) {
        setPrescriptions(response.data.data || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load prescriptions");
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = (prescription) => {
    const printContent = `
      <html>
        <head>
          <title>Prescription - ${prescription.doctor?.name}</title>
          <style>
            body { font-family: Arial, sans-serif; }
            .container { max-width: 800px; margin: 2rem auto; padding: 2rem; border: 1px solid #ddd; }
            .header { text-align: center; margin-bottom: 2rem; }
            .header h1 { margin: 0; color: #0f172a; }
            .doctor-info, .patient-info { margin-bottom: 1.5rem; }
            .label { font-weight: bold; color: #334155; }
            .medicines { margin-top: 1.5rem; }
            .medicine-item { margin-bottom: 1.5rem; padding: 1rem; background: #f8fafc; border-radius: 8px; }
            .footer { margin-top: 2rem; padding-top: 2rem; border-top: 1px solid #ddd; text-align: right; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Prescription</h1>
            </div>
            
            <div class="doctor-info">
              <p><span class="label">Doctor:</span> ${prescription.doctor?.name}</p>
              <p><span class="label">Specialization:</span> ${prescription.doctor?.specialization}</p>
            </div>
            
            <div class="patient-info">
              <p><span class="label">Patient:</span> ${user?.name}</p>
              <p><span class="label">Date:</span> ${new Date(prescription.createdAt).toLocaleDateString()}</p>
            </div>
            
            <div>
              <p><span class="label">Diagnosis:</span> ${prescription.diagnosis}</p>
            </div>
            
            <div class="medicines">
              <h3>Medicines</h3>
              ${prescription.medicines.map(med => `
                <div class="medicine-item">
                  <p><strong>${med.name}</strong></p>
                  <p><span class="label">Dosage:</span> ${med.dosage}</p>
                  <p><span class="label">Frequency:</span> ${med.frequency}</p>
                  <p><span class="label">Duration:</span> ${med.duration}</p>
                  ${med.instructions ? `<p><span class="label">Instructions:</span> ${med.instructions}</p>` : ''}
                </div>
              `).join('')}
            </div>
            
            ${prescription.notes ? `
              <div>
                <p><span class="label">Notes:</span> ${prescription.notes}</p>
              </div>
            ` : ''}
            
            <div class="footer">
              <p>Valid until: ${new Date(prescription.validUntil).toLocaleDateString()}</p>
            </div>
          </div>
        </body>
      </html>
    `;
    
    const printWindow = window.open('', '', 'width=800,height=600');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
  };

  const handleDownloadPDF = (prescription) => {
    // Simple text download for now (can be enhanced with a PDF library)
    const content = `PRESCRIPTION\n\nDoctor: ${prescription.doctor?.name}\nSpecialization: ${prescription.doctor?.specialization}\n\nPatient: ${user?.name}\nDate: ${new Date(prescription.createdAt).toLocaleDateString()}\n\nDiagnosis: ${prescription.diagnosis}\n\nMEDICINES:\n${prescription.medicines.map(med => `\n- ${med.name}\n  Dosage: ${med.dosage}\n  Frequency: ${med.frequency}\n  Duration: ${med.duration}\n  Instructions: ${med.instructions || 'N/A'}`).join('')}\n\nValid until: ${new Date(prescription.validUntil).toLocaleDateString()}`;
    
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
    element.setAttribute('download', `Prescription_${prescription.doctor?.name}_${Date.now()}.txt`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  if (loading && prescriptions.length === 0) {
    return (
      <div className="prescriptions-loading">
        <Loader2 size={40} className="spin" />
        <p>Loading your prescriptions...</p>
      </div>
    );
  }

  return (
    <div className="prescriptions-container">
      {/* Header */}
      <div className="prescriptions-header">
        <div>
          <h1>My Prescriptions</h1>
          <p>View and manage prescriptions from your doctors</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={20} />
          {error}
          <button onClick={() => setError("")}><X size={16} /></button>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          ✓ {success}
          <button onClick={() => setSuccess("")}><X size={16} /></button>
        </div>
      )}

      {/* Filter */}
      <div className="prescriptions-filter">
        <div className="filter-group">
          <Filter size={18} />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="filter-select"
          >
            <option value="active">Active Prescriptions</option>
            <option value="inactive">Inactive Prescriptions</option>
            <option value="completed">Completed Prescriptions</option>
          </select>
        </div>
      </div>

      {/* Prescriptions List */}
      <div className="prescriptions-list">
        {prescriptions.length === 0 ? (
          <div className="empty-state">
            <Pill size={48} className="empty-icon" />
            <h3>No prescriptions yet</h3>
            <p>Your prescriptions from doctors will appear here</p>
          </div>
        ) : (
          prescriptions.map((prescription) => (
            <div key={prescription._id} className="prescription-card">
              <div className="prescription-header">
                <div className="doctor-section">
                  <div className="doctor-avatar">
                    {prescription.doctor?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="doctor-info">
                    <h3>{prescription.doctor?.name}</h3>
                    <p className="specialization">{prescription.doctor?.specialization}</p>
                  </div>
                </div>
                <div className="prescription-status">
                  <span className={`status-badge status-${prescription.status}`}>
                    {prescription.status}
                  </span>
                </div>
              </div>

              <div className="prescription-body">
                <div className="prescription-row">
                  <span className="label">Diagnosis:</span>
                  <span className="value">{prescription.diagnosis}</span>
                </div>

                <div className="prescription-row">
                  <span className="label">Date:</span>
                  <span className="value">{new Date(prescription.createdAt).toLocaleDateString()}</span>
                </div>

                <div className="medicines-section">
                  <h4>Medicines ({prescription.medicines.length})</h4>
                  <div className="medicines-list">
                    {prescription.medicines.map((medicine, idx) => (
                      <div key={idx} className="medicine-item">
                        <div className="medicine-header">
                          <strong>{medicine.name}</strong>
                          <span className="dosage">{medicine.dosage}</span>
                        </div>
                        <div className="medicine-details">
                          <span className="frequency">
                            <Pill size={14} /> {medicine.frequency}
                          </span>
                          <span className="duration">
                            <Calendar size={14} /> {medicine.duration}
                          </span>
                        </div>
                        {medicine.instructions && (
                          <p className="instructions">{medicine.instructions}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {prescription.notes && (
                  <div className="notes-section">
                    <h4>Notes</h4>
                    <p>{prescription.notes}</p>
                  </div>
                )}

                <div className="prescription-footer">
                  <span className="valid-until">
                    Valid until: {new Date(prescription.validUntil).toLocaleDateString()}
                  </span>
                  <div className="prescription-actions">
                    <button
                      className="btn-action btn-print"
                      onClick={() => handlePrint(prescription)}
                      title="Print prescription"
                    >
                      <Print size={16} />
                    </button>
                    <button
                      className="btn-action btn-download"
                      onClick={() => handleDownloadPDF(prescription)}
                      title="Download prescription"
                    >
                      <Download size={16} />
                    </button>
                    <button
                      className="btn-action btn-view"
                      onClick={() => setSelectedPrescription(prescription)}
                      title="View details"
                    >
                      <FileText size={16} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Detail Modal */}
      {selectedPrescription && (
        <div className="modal-overlay" onClick={() => setSelectedPrescription(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Prescription Details</h2>
              <button className="btn-close" onClick={() => setSelectedPrescription(null)}>
                <X size={24} />
              </button>
            </div>

            <div className="modal-body">
              <div className="detail-section">
                <h3>Doctor Information</h3>
                <p><strong>Name:</strong> {selectedPrescription.doctor?.name}</p>
                <p><strong>Specialization:</strong> {selectedPrescription.doctor?.specialization}</p>
              </div>

              <div className="detail-section">
                <h3>Prescription Information</h3>
                <p><strong>Diagnosis:</strong> {selectedPrescription.diagnosis}</p>
                <p><strong>Date:</strong> {new Date(selectedPrescription.createdAt).toLocaleDateString()}</p>
                <p><strong>Valid Until:</strong> {new Date(selectedPrescription.validUntil).toLocaleDateString()}</p>
                <p><strong>Status:</strong> {selectedPrescription.status}</p>
              </div>

              <div className="detail-section">
                <h3>Medicines</h3>
                {selectedPrescription.medicines.map((medicine, idx) => (
                  <div key={idx} className="medicine-detail">
                    <h4>{medicine.name}</h4>
                    <p><strong>Dosage:</strong> {medicine.dosage}</p>
                    <p><strong>Frequency:</strong> {medicine.frequency}</p>
                    <p><strong>Duration:</strong> {medicine.duration}</p>
                    {medicine.instructions && (
                      <p><strong>Instructions:</strong> {medicine.instructions}</p>
                    )}
                    {medicine.sideEffects && (
                      <p><strong>Side Effects:</strong> {medicine.sideEffects}</p>
                    )}
                  </div>
                ))}
              </div>

              {selectedPrescription.notes && (
                <div className="detail-section">
                  <h3>Doctor's Notes</h3>
                  <p>{selectedPrescription.notes}</p>
                </div>
              )}

              {selectedPrescription.allergies?.length > 0 && (
                <div className="detail-section">
                  <h3>Noted Allergies</h3>
                  <ul>
                    {selectedPrescription.allergies.map((allergy, idx) => (
                      <li key={idx}>{allergy}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setSelectedPrescription(null)}>
                Close
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  handlePrint(selectedPrescription);
                  setSelectedPrescription(null);
                }}
              >
                <Print size={16} /> Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
