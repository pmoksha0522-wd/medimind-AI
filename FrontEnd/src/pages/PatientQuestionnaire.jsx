import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle,
  ChevronLeft,
  Clock,
  FileText,
  Home,
  Loader,
  MapPin,
  Phone,
  User,
  Video,
} from "lucide-react";
import "../styles/PatientQuestionnaire.css";

const API_URL = "http://localhost:5000/api";

const REASON_OPTIONS = [
  "Fever",
  "Infection",
  "Headache",
  "Body Pain",
  "Cough and Cold",
  "Stomach Problems",
  "Skin Problems",
  "General Health Checkup",
  "Follow-up Consultation",
  "Other",
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeGender = (value) => {
  const gender = String(value || "").trim().toLowerCase();
  return ["male", "female", "other"].includes(gender) ? gender : "";
};

const capitalize = (value = "") =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : "";

const getReasonId = (reason) =>
  `pq-reason-${reason.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const CONSULTATION_TYPE_LABELS = {
  video: "Video Call Consultation",
  phone: "Phone Call Consultation",
  "home-visit": "Home Visit Consultation",
  clinic: "Clinic Consultation",
  "in-person": "In-Person Consultation",
};

const getConsultationLabel = (value) =>
  CONSULTATION_TYPE_LABELS[String(value || "").toLowerCase()] ||
  value ||
  "Consultation";

const renderConsultationIcon = (value) => {
  const key = String(value || "").toLowerCase();
  if (key === "video") return <Video size={16} />;
  if (key === "phone") return <Phone size={16} />;
  if (key === "home-visit") return <Home size={16} />;
  return <MapPin size={16} />;
};

const getReasonList = (apt, questionnaire) => {
  const candidates =
    apt?.reasons?.length
      ? apt.reasons
      : questionnaire?.reasons?.length
        ? questionnaire.reasons
        : questionnaire?.basicInfo?.appointmentReasons?.length
          ? questionnaire.basicInfo.appointmentReasons
          : [
              apt?.reason ||
                questionnaire?.basicInfo?.appointmentReason ||
                "",
            ];
  return candidates.filter(Boolean);
};

const formatAppointmentDate = (value) => {
  if (!value) return "—";
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-");
    return `${day}/${month}/${year}`;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB");
};

const EMPTY_BASIC_INFO = {
  fullName: "",
  age: "",
  gender: "",
  mobileNumber: "",
  emailAddress: "",
};

const FIELD_IDS = {
  fullName: "pq-basic-name",
  age: "pq-basic-age",
  gender: "pq-basic-gender",
  mobileNumber: "pq-basic-phone",
  emailAddress: "pq-basic-email",
  reason: "pq-reason-fever",
  symptoms: "pq-symptoms",
};

export default function PatientQuestionnaire() {
  const { appointmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const [appointment, setAppointment] = useState(null);
  const [basicInfo, setBasicInfo] = useState(EMPTY_BASIC_INFO);
  const [reasons, setReasons] = useState([]);
  const [symptoms, setSymptoms] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    fetchAppointmentDetails();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId]);

  const prefillBasicInfo = (apt, savedBasicInfo) => {
    const dbPatient =
      apt.patient && typeof apt.patient === "object" ? apt.patient : {};
    const booking = apt.patientDetails || {};
    const isSomeoneElse = apt.bookingFor === "someone-else";

    const dbSource = isSomeoneElse
      ? {
          fullName: booking.name || dbPatient.name || user?.name || "",
          age: booking.age ?? dbPatient.age ?? user?.age ?? "",
          gender: booking.gender || dbPatient.gender || user?.gender || "",
          mobileNumber: booking.phone || dbPatient.phone || user?.phone || "",
          emailAddress: booking.email || dbPatient.email || user?.email || "",
        }
      : {
          fullName: dbPatient.name || booking.name || user?.name || "",
          age: dbPatient.age ?? booking.age ?? user?.age ?? "",
          gender: dbPatient.gender || booking.gender || user?.gender || "",
          mobileNumber: dbPatient.phone || booking.phone || user?.phone || "",
          emailAddress: dbPatient.email || booking.email || user?.email || "",
        };

    const merged = { ...dbSource, ...(savedBasicInfo || {}) };

    return {
      fullName: merged.fullName ? String(merged.fullName) : "",
      age:
        merged.age !== null && merged.age !== undefined && merged.age !== ""
          ? String(merged.age)
          : "",
      gender: normalizeGender(merged.gender),
      mobileNumber: merged.mobileNumber ? String(merged.mobileNumber) : "",
      emailAddress: merged.emailAddress ? String(merged.emailAddress) : "",
    };
  };

  const fetchAppointmentDetails = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `${API_URL}/appointments/${appointmentId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.data.success) {
        setLoadError(
          response.data.message || "Failed to load appointment details"
        );
        return;
      }

      const apt = response.data.appointment;
      setAppointment(apt);

      const existingQuestionnaire = apt.patientQuestionnaire;

      if (existingQuestionnaire?.isCompleted) {
        return;
      }

      setBasicInfo(
        prefillBasicInfo(apt, existingQuestionnaire?.basicInfo)
      );

      const rawReasons = getReasonList(apt, existingQuestionnaire);
      const knownReasons = rawReasons.filter((item) =>
        REASON_OPTIONS.includes(item)
      );
      const initialReasons = knownReasons.length
        ? Array.from(new Set(knownReasons))
        : rawReasons.length
          ? ["Other"]
          : [];
      setReasons(initialReasons);
      setSymptoms(
        initialReasons.includes("Other")
          ? existingQuestionnaire?.symptoms || apt.symptoms || ""
          : ""
      );
    } catch (err) {
      console.error("Error fetching appointment:", err);
      setLoadError(
        err.response?.data?.message || "Failed to load appointment details"
      );
    } finally {
      setLoading(false);
    }
  };

  const clearFieldError = (key) => {
    setFieldErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const scrollToFirstError = (errors) => {
    const firstKey = Object.keys(errors).find((key) => errors[key]);
    if (!firstKey) return;
    const id = FIELD_IDS[firstKey];

    window.setTimeout(() => {
      const element = document.getElementById(id);
      if (!element) return;
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      if (typeof element.focus === "function") {
        element.focus({ preventScroll: true });
      }
    }, 80);
  };

  const handleBasicChange = (field, value) => {
    setBasicInfo((prev) => ({ ...prev, [field]: value }));
    clearFieldError(field);
  };

  const handleReasonToggle = (value) => {
    const isSelected = reasons.includes(value);
    const nextReasons = isSelected
      ? reasons.filter((item) => item !== value)
      : [...reasons, value];
    const hasOther = nextReasons.includes("Other");

    setReasons(nextReasons);
    if (nextReasons.length > 0) clearFieldError("reason");
    if (!hasOther) {
      setSymptoms("");
      clearFieldError("symptoms");
    }
  };

  const handleSymptomsChange = (value) => {
    setSymptoms(value);
    if (value.trim()) clearFieldError("symptoms");
  };

  const validateForm = () => {
    const errors = {};
    const fullName = basicInfo.fullName.trim();
    const ageValue = String(basicInfo.age ?? "").trim();
    const age = Number(ageValue);
    const phone = basicInfo.mobileNumber.trim();
    const phoneDigits = phone.replace(/\D/g, "");
    const email = basicInfo.emailAddress.trim();

    if (!fullName) {
      errors.fullName = "Name is required";
    } else if (fullName.length > 100) {
      errors.fullName = "Name must be under 100 characters";
    }

    if (!ageValue) {
      errors.age = "Age is required";
    } else if (!Number.isInteger(age) || age < 1 || age > 120) {
      errors.age = "Please enter a valid age between 1 and 120";
    }

    if (!normalizeGender(basicInfo.gender)) {
      errors.gender = "Please select your gender";
    }

    if (!phone || phoneDigits.length < 7 || phoneDigits.length > 15) {
      errors.mobileNumber = "Please enter a valid mobile number";
    }

    if (!email) {
      errors.emailAddress = "Email address is required";
    } else if (!EMAIL_REGEX.test(email) || email.length > 254) {
      errors.emailAddress = "Please enter a valid email address";
    }

    if (!reasons.length) {
      errors.reason = "Please select at least one reason for consultation";
    }

    if (reasons.includes("Other") && !symptoms.trim()) {
      errors.symptoms = "Please describe your symptoms";
    }

    return errors;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      scrollToFirstError(errors);
      return;
    }

    setSubmitting(true);

    try {
      const token = localStorage.getItem("token");
      const primaryReason = reasons.includes("Other")
        ? "Other"
        : reasons[0] || "";
      const response = await axios.post(
        `${API_URL}/appointments/${appointmentId}/questionnaire`,
        {
          basicInfo: {
            fullName: basicInfo.fullName.trim(),
            age: Number(basicInfo.age),
            gender: normalizeGender(basicInfo.gender),
            mobileNumber: basicInfo.mobileNumber.trim(),
            emailAddress: basicInfo.emailAddress.trim(),
            appointmentReason: primaryReason,
            appointmentReasons: reasons,
          },
          reasons,
          reason: primaryReason,
          symptoms: reasons.includes("Other") ? symptoms.trim() : "",
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (response.data.success) {
        if (response.data.appointment) {
          setAppointment(response.data.appointment);
        }
        setJustSubmitted(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setError(
          response.data.message || "Failed to submit questionnaire"
        );
      }
    } catch (err) {
      console.error("Error submitting questionnaire:", err);
      setError(
        err.response?.data?.message ||
          "Failed to submit questionnaire. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="questionnaire-container">
        <div className="questionnaire-state-card">
          <Loader size={36} className="q-spinner" />
          <h2>Loading appointment details</h2>
          <p>Please wait while we load your appointment information.</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="questionnaire-container">
        <div className="questionnaire-state-card">
          <AlertCircle size={40} className="q-icon-error" />
          <h2>Unable to load appointment</h2>
          <p>{loadError}</p>
          <div className="q-state-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/appointments")}
            >
              Back to Appointments
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!appointment) {
    return null;
  }

  const questionnaire = appointment.patientQuestionnaire || {};
  const isCompleted = Boolean(questionnaire.isCompleted);

  if (isCompleted) {
    const savedBasic = questionnaire.basicInfo || {};
    const recipient = questionnaire.recipientDetails || {};
    const consultationType = (
      questionnaire.consultationType ||
      appointment.consultationType ||
      ""
    ).toLowerCase();
    const consultationLabel = getConsultationLabel(consultationType);
    const bookingFor = questionnaire.bookingFor || appointment.bookingFor || "myself";
    const isSomeoneElse = bookingFor === "someone-else";
    const patientName =
      appointment.patientDetails?.name ||
      savedBasic.fullName ||
      appointment.patient?.name ||
      recipient.name ||
      "—";
    const savedReasonList = getReasonList(appointment, questionnaire);
    const savedReason = savedReasonList.length
      ? savedReasonList.join(", ")
      : "—";
    const savedHasOther = savedReasonList.includes("Other");
    const savedSymptoms =
      appointment.symptoms || questionnaire.symptoms || "";
    const doctorName =
      appointment.doctor && typeof appointment.doctor === "object"
        ? appointment.doctor.name
        : "Selected Doctor";
    const doctorSpecialization =
      appointment.doctor && typeof appointment.doctor === "object"
        ? appointment.doctor.specialization
        : "";

    return (
      <div className="questionnaire-container">
        <div className="confirmation-card">
          <div className="confirmation-icon">
            <CheckCircle size={48} />
          </div>
          <h1>
            {justSubmitted
              ? "Questionnaire Submitted Successfully"
              : "Appointment Details Confirmed"}
          </h1>
          <p className="confirmation-message">
            {justSubmitted
              ? "Your questionnaire has been submitted. The doctor can now review your details before the consultation."
              : "Your appointment request and pre-booking questionnaire are saved. You can track the appointment status in My Appointments."}
          </p>

          <div className="confirmation-details">
            <div className="confirmation-row">
              <span>
                <FileText size={16} />
                Appointment ID
              </span>
              <strong>{appointment.appointmentId || "—"}</strong>
            </div>
            <div className="confirmation-row">
              <span>
                <User size={16} />
                Doctor
              </span>
              <strong>
                {doctorName}
                {doctorSpecialization ? ` • ${doctorSpecialization}` : ""}
              </strong>
            </div>
            <div className="confirmation-row">
              <span>
                <User size={16} />
                Booked For
              </span>
              <strong>{isSomeoneElse ? "Someone Else" : "Myself"}</strong>
            </div>
            <div className="confirmation-row">
              <span>
                <User size={16} />
                Patient
              </span>
              <strong>{patientName}</strong>
            </div>
            {isSomeoneElse && (
              <>
                <div className="confirmation-row">
                  <span>
                    <User size={16} />
                    Recipient Details
                  </span>
                  <strong>
                    {recipient.name || "—"}
                    {recipient.age ? `, ${recipient.age} yrs` : ""}
                    {recipient.gender ? `, ${capitalize(recipient.gender)}` : ""}
                  </strong>
                </div>
                <div className="confirmation-row">
                  <span>
                    <User size={16} />
                    Relationship
                  </span>
                  <strong>{recipient.relationship || "—"}</strong>
                </div>
              </>
            )}
            <div className="confirmation-row">
              <span>
                <Calendar size={16} />
                Appointment Date
              </span>
              <strong>{formatAppointmentDate(appointment.appointmentDate)}</strong>
            </div>
            <div className="confirmation-row">
              <span>
                <Clock size={16} />
                Appointment Time
              </span>
              <strong>{appointment.appointmentTime || "—"}</strong>
            </div>
            <div className="confirmation-row">
              <span>
                {renderConsultationIcon(consultationType)}
                Consultation Type
              </span>
              <strong>{consultationLabel}</strong>
            </div>
            <div className="confirmation-row">
              <span>
                <FileText size={16} />
                Main Reason
              </span>
              <strong>{savedReason}</strong>
            </div>
            {savedHasOther && savedSymptoms && (
              <div className="confirmation-row">
                <span>
                  <FileText size={16} />
                  Additional Symptoms
                </span>
                <strong>{savedSymptoms}</strong>
              </div>
            )}
            <div className="confirmation-row">
              <span>
                <User size={16} />
                Patient Name
              </span>
              <strong>{savedBasic.fullName || patientName}</strong>
            </div>
            <div className="confirmation-row">
              <span>
                <User size={16} />
                Contact
              </span>
              <strong>{savedBasic.mobileNumber || "—"}</strong>
            </div>
          </div>

          {consultationType === "video" && (
            <div className="confirmation-note pq-video-note" role="status">
              <Video size={18} />
              <p>
                This appointment is a Video Call Consultation. Secure joining
                details will be shared once available; no video link is generated
                here.
              </p>
            </div>
          )}

          <div className="confirmation-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => navigate("/appointments")}
            >
              View My Appointments
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/")}
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="questionnaire-container">
      <div className="questionnaire-top">
        <div className="questionnaire-header">
          <div className="questionnaire-icon">
            <FileText size={24} />
          </div>
          <div>
            <h1>Appointment Questionnaire</h1>
            <p>
              Confirm your basic information and main reason for consultation.
            </p>
          </div>
        </div>
        <div className="questionnaire-appointment-chip">
          <Calendar size={15} />
          <span>{formatAppointmentDate(appointment.appointmentDate)}</span>
          <span className="chip-divider">
            <Clock size={15} />
            {appointment.appointmentTime || "—"}
          </span>
          <span className="chip-divider">
            {renderConsultationIcon(appointment.consultationType)}
            {getConsultationLabel(appointment.consultationType)}
          </span>
        </div>
      </div>

      {error && (
        <div className="error-message" role="alert">
          <AlertCircle size={18} />
          <p>{error}</p>
        </div>
      )}

      <form className="questionnaire-form" onSubmit={handleSubmit} noValidate>
        <div className="form-section">
          <h3 className="section-title">Basic Information</h3>
          <p className="section-subtitle">
            Please confirm the patient details for this appointment.
          </p>

          <div className="form-fields-grid">
            <div
              className={`form-field required ${
                fieldErrors.fullName ? "has-error" : ""
              }`}
            >
              <label htmlFor="pq-basic-name">Patient Name</label>
              <input
                id="pq-basic-name"
                type="text"
                value={basicInfo.fullName}
                onChange={(event) =>
                  handleBasicChange("fullName", event.target.value)
                }
                placeholder="Enter full name"
                className={fieldErrors.fullName ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName ? "pq-basic-name-error" : undefined
                }
              />
              {fieldErrors.fullName && (
                <span id="pq-basic-name-error" className="field-error" role="alert">
                  {fieldErrors.fullName}
                </span>
              )}
            </div>

            <div
              className={`form-field required ${
                fieldErrors.age ? "has-error" : ""
              }`}
            >
              <label htmlFor="pq-basic-age">Age</label>
              <input
                id="pq-basic-age"
                type="number"
                min="1"
                max="120"
                step="1"
                value={basicInfo.age}
                onChange={(event) =>
                  handleBasicChange("age", event.target.value)
                }
                placeholder="Enter age"
                className={fieldErrors.age ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.age)}
                aria-describedby={
                  fieldErrors.age ? "pq-basic-age-error" : undefined
                }
              />
              {fieldErrors.age && (
                <span id="pq-basic-age-error" className="field-error" role="alert">
                  {fieldErrors.age}
                </span>
              )}
            </div>

            <div
              className={`form-field required ${
                fieldErrors.gender ? "has-error" : ""
              }`}
            >
              <label htmlFor="pq-basic-gender">Gender</label>
              <select
                id="pq-basic-gender"
                value={basicInfo.gender}
                onChange={(event) =>
                  handleBasicChange("gender", event.target.value)
                }
                className={fieldErrors.gender ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.gender)}
                aria-describedby={
                  fieldErrors.gender ? "pq-basic-gender-error" : undefined
                }
              >
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
              {fieldErrors.gender && (
                <span
                  id="pq-basic-gender-error"
                  className="field-error"
                  role="alert"
                >
                  {fieldErrors.gender}
                </span>
              )}
            </div>

            <div
              className={`form-field required ${
                fieldErrors.mobileNumber ? "has-error" : ""
              }`}
            >
              <label htmlFor="pq-basic-phone">Mobile Number</label>
              <input
                id="pq-basic-phone"
                type="tel"
                value={basicInfo.mobileNumber}
                onChange={(event) =>
                  handleBasicChange("mobileNumber", event.target.value)
                }
                placeholder="Enter mobile number"
                className={fieldErrors.mobileNumber ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.mobileNumber)}
                aria-describedby={
                  fieldErrors.mobileNumber ? "pq-basic-phone-error" : undefined
                }
              />
              {fieldErrors.mobileNumber && (
                <span
                  id="pq-basic-phone-error"
                  className="field-error"
                  role="alert"
                >
                  {fieldErrors.mobileNumber}
                </span>
              )}
            </div>

            <div
              className={`form-field required ${
                fieldErrors.emailAddress ? "has-error" : ""
              }`}
            >
              <label htmlFor="pq-basic-email">Email Address</label>
              <input
                id="pq-basic-email"
                type="email"
                value={basicInfo.emailAddress}
                onChange={(event) =>
                  handleBasicChange("emailAddress", event.target.value)
                }
                placeholder="Enter email address"
                className={fieldErrors.emailAddress ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.emailAddress)}
                aria-describedby={
                  fieldErrors.emailAddress ? "pq-basic-email-error" : undefined
                }
              />
              {fieldErrors.emailAddress && (
                <span
                  id="pq-basic-email-error"
                  className="field-error"
                  role="alert"
                >
                  {fieldErrors.emailAddress}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3 className="section-title">Main Reason for Consultation</h3>
          <p className="section-subtitle">
            What is the main reason for your consultation? Select all that apply.
          </p>

          <div
            className={`pq-options-grid ${
              fieldErrors.reason ? "has-error" : ""
            }`}
            role="group"
            aria-label="Main reason for consultation"
          >
            {REASON_OPTIONS.map((option) => {
              const inputId = getReasonId(option);
              const selected = reasons.includes(option);

              return (
                <label
                  key={option}
                  htmlFor={inputId}
                  className={`pq-option-card ${selected ? "selected" : ""}`}
                >
                  <input
                    id={inputId}
                    type="checkbox"
                    name="pq-consultation-reason"
                    value={option}
                    checked={selected}
                    onChange={() => handleReasonToggle(option)}
                    className="pq-option-input"
                  />
                  <span className="pq-option-check" aria-hidden="true">
                    <Check size={13} strokeWidth={3} />
                  </span>
                  <span>{option}</span>
                </label>
              );
            })}
          </div>

          {fieldErrors.reason && (
            <span id="pq-reason-error" className="field-error" role="alert">
              {fieldErrors.reason}
            </span>
          )}

          {reasons.includes("Other") && (
            <div
              className={`form-field required pq-other-field ${
                fieldErrors.symptoms ? "has-error" : ""
              }`}
            >
              <label htmlFor="pq-symptoms">Describe Your Symptoms</label>
              <textarea
                id="pq-symptoms"
                rows={4}
                value={symptoms}
                onChange={(event) => handleSymptomsChange(event.target.value)}
                placeholder="Please describe your symptoms or reason for consultation."
                className={fieldErrors.symptoms ? "input-error" : ""}
                aria-invalid={Boolean(fieldErrors.symptoms)}
                aria-describedby={
                  fieldErrors.symptoms ? "pq-symptoms-error" : undefined
                }
              />
              {fieldErrors.symptoms && (
                <span id="pq-symptoms-error" className="field-error" role="alert">
                  {fieldErrors.symptoms}
                </span>
              )}
            </div>
          )}
        </div>

        <div className="button-group">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => navigate("/appointments")}
            disabled={submitting}
          >
            <ChevronLeft size={16} />
            Back to Appointments
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Loader size={16} className="q-spinner" />
                Submitting...
              </>
            ) : (
              "Submit Questionnaire"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
