import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import {
  ChevronRight,
  ChevronLeft,
  Loader,
  AlertCircle,
  CheckCircle,
  Heart,
  Users,
  MapPin,
  FileText,
  X
} from "lucide-react";
import "../styles/BookAppointment.css";

export default function BookAppointment() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [phase, setPhase] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [appointmentId, setAppointmentId] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);

  const [formData, setFormData] = useState({
    selectedService: location.state?.selectedService || null,
    termsAccepted: false,
    reason: "",
    symptoms: "",
    symptomStartDate: "",
    symptomDuration: "",
    previousDoctorConsultation: false,
    previousCondition: "",
    uploadedDocuments: [],
    bookingFor: "myself",
    patientDetails: {
      name: user?.name || "",
      age: user?.age || "",
      gender: user?.gender || "",
      phone: user?.phone || "",
      email: user?.email || "",
      relationship: "",
      existingMedicalConditions: "",
      medicalHistory: ""
    },
    consultationType: "phone",
    location: {
      country: "India",
      state: "",
      city: "",
      areaOrPincode: "",
      fullAddress: "",
      landmark: ""
    },
    appointmentDate: "",
    appointmentTime: "",
    doctorId: "",
    doctor: null
  });

  // Fetch doctors when phase 8 is reached
  useEffect(() => {
    if (phase === 8) {
      fetchDoctors();
    }
  }, [phase, formData.consultationType]);

  // Fetch time slots when date changes in phase 9
  useEffect(() => {
    if (phase === 9 && formData.doctorId && formData.appointmentDate) {
      fetchTimeSlots();
    }
  }, [phase, formData.appointmentDate, formData.doctorId]);

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(
        `http://localhost:5000/api/appointments/doctors?consultationType=${formData.consultationType}`
      );
      if (response.data.success) {
        setDoctors(response.data.doctors || []);
      } else {
        setError("No doctors available");
      }
    } catch (err) {
      console.error("Error fetching doctors:", err);
      setError("Failed to load doctors. Please try again.");
      setDoctors([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchTimeSlots = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await axios.get(
        `http://localhost:5000/api/appointments/slots?doctorId=${formData.doctorId}&date=${formData.appointmentDate}&consultationType=${formData.consultationType}`
      );
      if (response.data.success) {
        setSlots(response.data.slots || []);
      } else {
        setError("No slots available for this date");
        setSlots([]);
      }
    } catch (err) {
      console.error("Error fetching time slots:", err);
      setError("Failed to load time slots. Please try again.");
      setSlots([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const newDocs = files.map(file => ({
      name: file.name,
      file: file
    }));
    setFormData({
      ...formData,
      uploadedDocuments: [...formData.uploadedDocuments, ...newDocs]
    });
  };

  const removeFile = (idx) => {
    setFormData({
      ...formData,
      uploadedDocuments: formData.uploadedDocuments.filter((_, i) => i !== idx)
    });
  };

  const validatePhase = () => {
    switch (phase) {
      case 1:
        if (!formData.termsAccepted) {
          setError("Please accept the terms and conditions");
          return false;
        }
        break;
      case 2:
        if (!formData.reason || !formData.symptoms || !formData.symptomStartDate || !formData.symptomDuration) {
          setError("Please fill all required fields");
          return false;
        }
        break;
      case 4:
        if (formData.bookingFor === "someone-else") {
          if (!formData.patientDetails.name || !formData.patientDetails.age || !formData.patientDetails.gender || !formData.patientDetails.phone) {
            setError("Please fill all required fields");
            return false;
          }
        }
        break;
      case 6:
        if (!formData.location.state || !formData.location.city || !formData.location.areaOrPincode) {
          setError("Please fill all required fields");
          return false;
        }
        break;
      case 7:
        if (!formData.appointmentDate) {
          setError("Please select an appointment date");
          return false;
        }
        break;
      case 8:
        if (!formData.doctorId || !formData.doctor) {
          setError("Please select a doctor");
          return false;
        }
        break;
      case 9:
        if (!formData.appointmentTime) {
          setError("Please select a time slot");
          return false;
        }
        break;
      case 10:
        // Phase 10 is just review, no validation needed here
        break;
      default:
        break;
    }
    setError(null);
    return true;
  };

  const handleNext = async () => {
    if (!validatePhase()) {
      return;
    }

    if (phase < 10) {
      setPhase(phase + 1);
    } else {
      await submitAppointment();
    }
  };

  const handlePrevious = () => {
    if (phase > 1) {
      setPhase(phase - 1);
    }
  };

  const submitAppointment = async () => {
    setLoading(true);
    setError(null);

    try {
      const payload = {
        consultationService: formData.selectedService.name,
        consultationType: formData.consultationType,
        bookingFor: formData.bookingFor,
        patientDetails: formData.patientDetails,
        reason: formData.reason,
        symptoms: formData.symptoms,
        symptomStartDate: formData.symptomStartDate,
        symptomDuration: formData.symptomDuration,
        previousDoctorConsultation: formData.previousDoctorConsultation,
        previousCondition: formData.previousCondition,
        location: formData.location,
        appointmentDate: formData.appointmentDate,
        appointmentTime: formData.appointmentTime,
        doctorId: formData.doctorId,
        consultationFee: formData.doctor?.consultationFee || 500,
        additionalCharges: formData.consultationType === "home-visit" ? 500 : 0,
        termsAccepted: true
      };

      const response = await axios.post(
        "http://localhost:5000/api/appointments",
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      if (response.data.success) {
        setSuccess(true);
        setAppointmentId(response.data.appointmentId);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to book appointment");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return <SuccessScreen appointmentId={appointmentId} navigate={navigate} />;
  }

  return (
    <div className="ba-container">
      <div className="ba-progress">
        <div className="ba-progress-bar">
          <div className="ba-progress-fill" style={{ width: `${(phase / 10) * 100}%` }} />
        </div>
        <p className="ba-progress-text">Step {phase} of 10</p>
      </div>

      <div className="ba-content">
        {error && (
          <div className="ba-error">
            <AlertCircle size={20} />
            <p>{error}</p>
          </div>
        )}

        {phase === 1 && renderPhase1(formData, setFormData)}
        {phase === 2 && renderPhase2(formData, setFormData)}
        {phase === 3 && renderPhase3(formData, setFormData, handleFileUpload, removeFile)}
        {phase === 4 && renderPhase4(formData, setFormData)}
        {phase === 5 && renderPhase5(formData, setFormData)}
        {phase === 6 && renderPhase6(formData, setFormData)}
        {phase === 7 && renderPhase7(formData, setFormData)}
        {phase === 8 && renderPhase8(formData, setFormData, doctors, loading)}
        {phase === 9 && renderPhase9(formData, setFormData, slots, loading)}
        {phase === 10 && renderPhase10(formData)}

        <div className="ba-actions">
          <button
            className="ba-btn-prev"
            onClick={handlePrevious}
            disabled={phase === 1}
          >
            <ChevronLeft size={18} />
            Previous
          </button>
          <button
            className="ba-btn-next"
            onClick={handleNext}
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader size={18} className="spinner" />
                Processing...
              </>
            ) : (
              <>
                {phase === 10 ? "Book Appointment" : "Next"}
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function renderPhase1(formData, setFormData) {
  return (
    <div className="ba-phase">
      <h2>Terms & Agreement</h2>
      <div className="ba-agreement-box">
        <p>
          Before proceeding with your appointment, please review and understand the following information.
        </p>
        <div className="ba-agreement-text">
          <p>
            I understand that MediMind-AI provides healthcare consultation booking services. 
            AI-generated predictions are informational and are not a substitute for professional 
            medical diagnosis or treatment.
          </p>
          <p>
            I agree to provide accurate information and understand that my submitted medical 
            information will be handled according to the platform's privacy policy.
          </p>
        </div>
        <label className="ba-checkbox">
          <input
            type="checkbox"
            checked={formData.termsAccepted}
            onChange={(e) => setFormData({ ...formData, termsAccepted: e.target.checked })}
          />
          <span>I understand and agree to the above terms</span>
        </label>
      </div>
    </div>
  );
}

function renderPhase2(formData, setFormData) {
  return (
    <div className="ba-phase">
      <h2>What is the reason for your request?</h2>
      
      <div className="ba-form-group">
        <label>Main reason for consultation *</label>
        <select
          value={formData.reason}
          onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
          required
        >
          <option value="">Select a reason</option>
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

      <div className="ba-form-group">
        <label>Describe your symptoms or health concerns *</label>
        <textarea
          value={formData.symptoms}
          onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
          placeholder="Please provide detailed information about your symptoms..."
          rows="5"
          required
        />
      </div>

      <div className="ba-form-group">
        <label>When did the problem start? *</label>
        <input
          type="date"
          value={formData.symptomStartDate}
          onChange={(e) => setFormData({ ...formData, symptomStartDate: e.target.value })}
          required
        />
      </div>

      <div className="ba-form-group">
        <label>How long have you experienced this problem? *</label>
        <input
          type="text"
          value={formData.symptomDuration}
          onChange={(e) => setFormData({ ...formData, symptomDuration: e.target.value })}
          placeholder="e.g., 3 days, 2 weeks, 1 month"
          required
        />
      </div>

      <label className="ba-checkbox">
        <input
          type="checkbox"
          checked={formData.previousDoctorConsultation}
          onChange={(e) => setFormData({ ...formData, previousDoctorConsultation: e.target.checked })}
        />
        <span>I have consulted a doctor previously for this</span>
      </label>

      {formData.previousDoctorConsultation && (
        <div className="ba-form-group">
          <label>Is this a follow-up for an existing condition?</label>
          <input
            type="text"
            value={formData.previousCondition}
            onChange={(e) => setFormData({ ...formData, previousCondition: e.target.value })}
            placeholder="Describe the condition..."
          />
        </div>
      )}
    </div>
  );
}

function renderPhase3(formData, setFormData, handleFileUpload, removeFile) {
  return (
    <div className="ba-phase">
      <h2>Would you like to upload any medical documents?</h2>
      
      <div className="ba-upload-options">
        <button
          className="ba-upload-btn ba-upload-primary"
          onClick={() => document.getElementById("fileInput").click()}
        >
          <FileText size={24} />
          <span>Yes, Upload Files</span>
        </button>
        <button
          className="ba-upload-btn"
          onClick={() => setPhase(4)}
        >
          <span>No, Continue Without</span>
        </button>
      </div>

      <input
        type="file"
        id="fileInput"
        multiple
        accept=".pdf,.jpg,.jpeg,.png"
        onChange={handleFileUpload}
        style={{ display: "none" }}
      />

      {formData.uploadedDocuments.length > 0 && (
        <div className="ba-uploaded-files">
          <h4>Uploaded Documents:</h4>
          {formData.uploadedDocuments.map((doc, idx) => (
            <div key={idx} className="ba-file-item">
              <FileText size={18} />
              <span>{doc.name}</span>
              <button
                className="ba-remove-file"
                onClick={() => removeFile(idx)}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function renderPhase4(formData, setFormData) {
  return (
    <div className="ba-phase">
      <h2>Who are you booking this appointment for?</h2>
      
      <div className="ba-selection-cards">
        <div
          className={`ba-selection-card ${formData.bookingFor === "myself" ? "selected" : ""}`}
          onClick={() => setFormData({ ...formData, bookingFor: "myself" })}
        >
          <Heart size={40} />
          <h3>Myself</h3>
          <p>Book an appointment for my own healthcare</p>
        </div>

        <div
          className={`ba-selection-card ${formData.bookingFor === "someone-else" ? "selected" : ""}`}
          onClick={() => setFormData({ ...formData, bookingFor: "someone-else" })}
        >
          <Users size={40} />
          <h3>Someone Else</h3>
          <p>Book for a family member or another person</p>
        </div>
      </div>

      {formData.bookingFor === "someone-else" && (
        <div className="ba-form-group">
          <label>Full Name *</label>
          <input
            type="text"
            value={formData.patientDetails.name}
            onChange={(e) => setFormData({
              ...formData,
              patientDetails: { ...formData.patientDetails, name: e.target.value }
            })}
            required
          />

          <label>Age *</label>
          <input
            type="number"
            value={formData.patientDetails.age}
            onChange={(e) => setFormData({
              ...formData,
              patientDetails: { ...formData.patientDetails, age: e.target.value }
            })}
            required
          />

          <label>Gender *</label>
          <select
            value={formData.patientDetails.gender}
            onChange={(e) => setFormData({
              ...formData,
              patientDetails: { ...formData.patientDetails, gender: e.target.value }
            })}
            required
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>

          <label>Relationship *</label>
          <input
            type="text"
            value={formData.patientDetails.relationship}
            onChange={(e) => setFormData({
              ...formData,
              patientDetails: { ...formData.patientDetails, relationship: e.target.value }
            })}
            placeholder="e.g., Father, Mother, Child"
            required
          />

          <label>Contact Number *</label>
          <input
            type="tel"
            value={formData.patientDetails.phone}
            onChange={(e) => setFormData({
              ...formData,
              patientDetails: { ...formData.patientDetails, phone: e.target.value }
            })}
            required
          />

          <label>Email (Optional)</label>
          <input
            type="email"
            value={formData.patientDetails.email}
            onChange={(e) => setFormData({
              ...formData,
              patientDetails: { ...formData.patientDetails, email: e.target.value }
            })}
          />

          <label className="ba-checkbox">
            <input
              type="checkbox"
              checked={!!formData.patientDetails.existingMedicalConditions}
              onChange={(e) => setFormData({
                ...formData,
                patientDetails: {
                  ...formData.patientDetails,
                  existingMedicalConditions: e.target.checked ? "yes" : ""
                }
              })}
            />
            <span>This person has existing medical conditions</span>
          </label>

          {formData.patientDetails.existingMedicalConditions && (
            <div className="ba-form-group">
              <label>Medical Conditions Details</label>
              <textarea
                value={formData.patientDetails.medicalHistory}
                onChange={(e) => setFormData({
                  ...formData,
                  patientDetails: { ...formData.patientDetails, medicalHistory: e.target.value }
                })}
                placeholder="Describe any existing medical conditions..."
                rows="4"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function renderPhase5(formData, setFormData) {
  return (
    <div className="ba-phase">
      <h2>How would you like to consult with the doctor?</h2>
      
      <div className="ba-consultation-cards">
        <div
          className={`ba-consultation-card ${formData.consultationType === "phone" ? "selected" : ""}`}
          onClick={() => setFormData({ ...formData, consultationType: "phone" })}
        >
          <Heart size={36} />
          <h3>Phone Consultation</h3>
          <p>Speak with a doctor over a phone call</p>
          <span className="ba-badge">Convenient & Remote</span>
        </div>

        <div
          className={`ba-consultation-card ${formData.consultationType === "clinic" ? "selected" : ""}`}
          onClick={() => setFormData({ ...formData, consultationType: "clinic" })}
        >
          <MapPin size={36} />
          <h3>Clinic Consultation</h3>
          <p>Visit the doctor's clinic</p>
          <span className="ba-badge">Face-to-Face</span>
        </div>

        <div
          className={`ba-consultation-card ${formData.consultationType === "home-visit" ? "selected" : ""}`}
          onClick={() => setFormData({ ...formData, consultationType: "home-visit" })}
        >
          <Heart size={36} />
          <h3>Home Visit Consultation</h3>
          <p>A doctor visits your home</p>
          <span className="ba-badge">At Your Convenience</span>
        </div>
      </div>
    </div>
  );
}

function renderPhase6(formData, setFormData) {
  return (
    <div className="ba-phase">
      <h2>Where are you based?</h2>
      
      <div className="ba-location-toggle">
        <button
          className={formData.location.country === "India" ? "active" : ""}
          onClick={() => setFormData({
            ...formData,
            location: { ...formData.location, country: "India" }
          })}
        >
          India
        </button>
        <button
          className={formData.location.country !== "India" ? "active" : ""}
          onClick={() => setFormData({
            ...formData,
            location: { ...formData.location, country: "Other" }
          })}
        >
          International
        </button>
      </div>

      {formData.location.country === "India" ? (
        <div className="ba-form-group">
          <label>State *</label>
          <input
            type="text"
            value={formData.location.state}
            onChange={(e) => setFormData({
              ...formData,
              location: { ...formData.location, state: e.target.value }
            })}
            placeholder="e.g., Maharashtra"
            required
          />

          <label>City *</label>
          <input
            type="text"
            value={formData.location.city}
            onChange={(e) => setFormData({
              ...formData,
              location: { ...formData.location, city: e.target.value }
            })}
            placeholder="e.g., Mumbai"
            required
          />

          <label>Area / PIN Code *</label>
          <input
            type="text"
            value={formData.location.areaOrPincode}
            onChange={(e) => setFormData({
              ...formData,
              location: { ...formData.location, areaOrPincode: e.target.value }
            })}
            placeholder="e.g., 400001"
            required
          />

          <label>Contact Number with Country Code *</label>
          <input
            type="tel"
            value={formData.patientDetails.phone}
            onChange={(e) => setFormData({
              ...formData,
              patientDetails: { ...formData.patientDetails, phone: e.target.value }
            })}
            placeholder="+91 XXXXXXXXXX"
            required
          />
        </div>
      ) : (
        <div className="ba-form-group">
          <label>Country *</label>
          <input
            type="text"
            value={formData.location.country}
            onChange={(e) => setFormData({
              ...formData,
              location: { ...formData.location, country: e.target.value }
            })}
            required
          />

          <label>City *</label>
          <input
            type="text"
            value={formData.location.city}
            onChange={(e) => setFormData({
              ...formData,
              location: { ...formData.location, city: e.target.value }
            })}
            required
          />

          <label>International Phone Number *</label>
          <input
            type="tel"
            value={formData.patientDetails.phone}
            onChange={(e) => setFormData({
              ...formData,
              patientDetails: { ...formData.patientDetails, phone: e.target.value }
            })}
            placeholder="e.g., +1 2025551234"
            required
          />
        </div>
      )}
    </div>
  );
}

function renderPhase7(formData, setFormData) {
  const consultationType = formData.consultationType;

  if (consultationType === "phone") {
    return (
      <div className="ba-phase">
        <h2>Phone Consultation Details</h2>
        <div className="ba-info-box">
          <p><strong>Consultation Type:</strong> Phone Call</p>
          <p><strong>Duration:</strong> 30 minutes</p>
          <p><strong>Fee:</strong> ₹500 - ₹2000 (varies by doctor)</p>
        </div>
        <div className="ba-form-group">
          <label>Preferred Date *</label>
          <input
            type="date"
            value={formData.appointmentDate}
            onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
            min={new Date().toISOString().split("T")[0]}
            required
          />
        </div>
      </div>
    );
  } else if (consultationType === "clinic") {
    return (
      <div className="ba-phase">
        <h2>Clinic Consultation Details</h2>
        <div className="ba-info-box">
          <p><strong>Consultation Type:</strong> In-Person at Clinic</p>
          <p><strong>Duration:</strong> 30-45 minutes</p>
          <p><strong>Fee:</strong> ₹800 - ₹3000 (varies by doctor)</p>
        </div>
        <div className="ba-form-group">
          <label>Preferred Date *</label>
          <input
            type="date"
            value={formData.appointmentDate}
            onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
            min={new Date().toISOString().split("T")[0]}
            required
          />
        </div>
      </div>
    );
  } else {
    return (
      <div className="ba-phase">
        <h2>Home Visit Consultation Details</h2>
        <div className="ba-info-box">
          <p><strong>Consultation Type:</strong> Doctor Home Visit</p>
          <p><strong>Duration:</strong> 45-60 minutes</p>
          <p><strong>Fee:</strong> ₹1500 - ₹5000 + Travel Charges</p>
        </div>
        <div className="ba-form-group">
          <label>Preferred Date *</label>
          <input
            type="date"
            value={formData.appointmentDate}
            onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
            min={new Date().toISOString().split("T")[0]}
            required
          />
        </div>
      </div>
    );
  }
}

function renderPhase8(formData, setFormData, doctors, loading) {
  return (
    <div className="ba-phase">
      <h2>Select Your Doctor</h2>
      <p style={{ color: "var(--ba-muted)", marginBottom: "20px" }}>
        Choose a {formData.consultationType} consultation doctor
      </p>
      {loading ? (
        <div className="ba-loading">
          <Loader size={40} className="spinner" />
          <p>Loading available doctors...</p>
        </div>
      ) : doctors && doctors.length > 0 ? (
        <div className="ba-doctors-grid">
          {doctors.map((doctor) => (
            <div
              key={doctor._id}
              className={`ba-doctor-card ${formData.doctorId === doctor._id ? "selected" : ""}`}
              onClick={() => setFormData({ ...formData, doctorId: doctor._id, doctor })}
            >
              <div className="ba-doctor-info">
                <h3>{doctor.name}</h3>
                <p className="ba-specialization">{doctor.specialization || "General Physician"}</p>
                {doctor.experience && (
                  <p className="ba-experience">{doctor.experience}+ years experience</p>
                )}
                <p className="ba-fee">₹{doctor.consultationFee || 500}/consultation</p>
                {doctor.rating && doctor.rating > 0 && (
                  <p className="ba-rating">⭐ {doctor.rating}/5</p>
                )}
              </div>
              <div className="ba-doctor-select">
                <input
                  type="radio"
                  name="doctor"
                  checked={formData.doctorId === doctor._id}
                  onChange={() => setFormData({ ...formData, doctorId: doctor._id, doctor })}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="ba-empty">
          <AlertCircle size={40} />
          <p>No doctors available for {formData.consultationType} consultation</p>
          <p style={{ fontSize: "12px", color: "var(--ba-muted)", marginTop: "10px" }}>
            Please try a different consultation type or date
          </p>
        </div>
      )}
    </div>
  );
}

function renderPhase9(formData, setFormData, slots, loading) {
  return (
    <div className="ba-phase">
      <h2>Select Appointment Date & Time</h2>
      <div className="ba-form-group">
        <label>Preferred Date *</label>
        <input
          type="date"
          value={formData.appointmentDate}
          onChange={(e) => setFormData({ ...formData, appointmentDate: e.target.value })}
          min={new Date().toISOString().split("T")[0]}
          required
        />
      </div>

      {!formData.appointmentDate ? (
        <div style={{ padding: "20px", backgroundColor: "#f0f4f8", borderRadius: "8px", color: "var(--ba-muted)" }}>
          <p>Please select a date to view available time slots</p>
        </div>
      ) : loading ? (
        <div className="ba-loading">
          <Loader size={40} className="spinner" />
          <p>Loading available time slots...</p>
        </div>
      ) : (
        <div className="ba-form-group">
          <label>Select Time Slot *</label>
          <div className="ba-slots-grid">
            {slots && slots.length > 0 ? (
              slots.map((slot, idx) => (
                <button
                  key={idx}
                  className={`ba-slot-btn ${formData.appointmentTime === slot.startTime ? "selected" : ""}`}
                  onClick={() => setFormData({ ...formData, appointmentTime: slot.startTime })}
                  disabled={slot.isBooked}
                  title={slot.isBooked ? "This slot is already booked" : ""}
                >
                  {slot.startTime} - {slot.endTime}
                </button>
              ))
            ) : (
              <p style={{ gridColumn: "1/-1", color: "var(--ba-muted)", textAlign: "center", padding: "20px" }}>
                No available slots for this date. Please choose another date.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function renderPhase10(formData) {
  const totalAmount = (formData.doctor?.consultationFee || 500) + (formData.consultationType === "home-visit" ? 500 : 0);

  return (
    <div className="ba-phase">
      <h2>Review Your Appointment</h2>
      
      {formData.selectedService && (
        <div className="ba-summary-section">
          <h4>Service Details</h4>
          <div className="ba-summary-item">
            <span>Service:</span>
            <strong>{formData.selectedService?.name || "N/A"}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Consultation Type:</span>
            <strong>{formData.consultationType?.toUpperCase() || "N/A"}</strong>
          </div>
        </div>
      )}

      {(formData.patientDetails?.name || formData.patientDetails?.age || formData.patientDetails?.phone) && (
        <div className="ba-summary-section">
          <h4>Patient Information</h4>
          <div className="ba-summary-item">
            <span>Name:</span>
            <strong>{formData.patientDetails.name || "N/A"}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Age:</span>
            <strong>{formData.patientDetails.age || "N/A"}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Phone:</span>
            <strong>{formData.patientDetails.phone || "N/A"}</strong>
          </div>
        </div>
      )}

      {(formData.reason || formData.symptoms) && (
        <div className="ba-summary-section">
          <h4>Health Concern</h4>
          <div className="ba-summary-item">
            <span>Reason:</span>
            <strong>{formData.reason || "N/A"}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Symptoms:</span>
            <strong>{formData.symptoms || "N/A"}</strong>
          </div>
        </div>
      )}

      {(formData.doctor?.name || formData.appointmentDate || formData.appointmentTime) && (
        <div className="ba-summary-section">
          <h4>Doctor & Appointment</h4>
          <div className="ba-summary-item">
            <span>Doctor:</span>
            <strong>{formData.doctor?.name || "N/A"}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Specialization:</span>
            <strong>{formData.doctor?.specialization || "N/A"}</strong>
          </div>
          <div className="ba-summary-item">
            <span>Date & Time:</span>
            <strong>
              {formData.appointmentDate 
                ? `${new Date(formData.appointmentDate).toLocaleDateString()} at ${formData.appointmentTime || "N/A"}`
                : "N/A"
              }
            </strong>
          </div>
        </div>
      )}

      {(formData.location?.city || formData.location?.state) && (
        <div className="ba-summary-section">
          <h4>Location</h4>
          <div className="ba-summary-item">
            <span>City:</span>
            <strong>{formData.location.city || "N/A"}, {formData.location.state || "N/A"}</strong>
          </div>
        </div>
      )}

      {formData.uploadedDocuments?.length > 0 && (
        <div className="ba-summary-section">
          <h4>Uploaded Documents</h4>
          <div className="ba-summary-item">
            <span>Files:</span>
            <strong>{formData.uploadedDocuments.length} file(s) attached</strong>
          </div>
        </div>
      )}

      <div className="ba-summary-section ba-pricing">
        <h4>Payment Summary</h4>
        <div className="ba-summary-item">
          <span>Consultation Fee:</span>
          <strong>₹{formData.doctor?.consultationFee || 500}</strong>
        </div>
        {formData.consultationType === "home-visit" && (
          <div className="ba-summary-item">
            <span>Travel Charges:</span>
            <strong>₹500</strong>
          </div>
        )}
        <div className="ba-summary-item ba-total">
          <span>Total Amount:</span>
          <strong>₹{totalAmount}</strong>
        </div>
      </div>

      <div className="ba-confirmation-box">
        <Heart size={20} />
        <p>
          By booking this appointment, you agree to the terms and conditions 
          and medical privacy policy.
        </p>
      </div>
    </div>
  );
}

function SuccessScreen({ appointmentId, navigate }) {
  return (
    <div className="ba-success">
      <div className="ba-success-card">
        <CheckCircle size={64} className="ba-success-icon" />
        <h1>Appointment Booked Successfully!</h1>
        <p>Your appointment request has been successfully submitted.</p>
        
        <div className="ba-success-details">
          <p><strong>Appointment ID:</strong> {appointmentId}</p>
          <p>Your appointment details have been sent to your email</p>
          <p>You will receive a confirmation once the doctor accepts your request</p>
        </div>

        <div className="ba-success-actions">
          <button
            className="ba-btn-primary"
            onClick={() => navigate("/appointments")}
          >
            View My Appointments
          </button>
          <button
            className="ba-btn-secondary"
            onClick={() => navigate("/")}
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
