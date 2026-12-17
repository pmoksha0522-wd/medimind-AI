import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import axios from "axios";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Heart,
  Home,
  Loader,
  MapPin,
  Phone,
  User,
  Users,
  Video,
} from "lucide-react";
import DatePicker, {
  formatDisplayDate,
  getTodayString,
<<<<<<< HEAD
  parseDateString,
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
} from "../components/DatePicker";
import "../styles/BookAppointment.css";

const API_BASE = "http://localhost:5000";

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

<<<<<<< HEAD
const GENERAL_CARE_SPECIALTIES = [
  "general physician",
  "general practitioner",
  "family medicine",
  "primary care",
  "internal medicine",
];

const SPECIALTIES_BY_REASON = {
  Fever: ["infectious disease"],
  Infection: ["infectious disease"],
  Headache: ["neurolog"],
  "Body Pain": ["orthop", "rheumat", "pain medicine", "physiatry", "physical medicine"],
  "Cough and Cold": ["pulmon", "respiratory", "infectious disease"],
  "Stomach Problems": ["gastroenter", "digestive"],
  "Skin Problems": ["dermatolog", "skin"],
  "General Health Checkup": [],
};

const getRelevantDoctors = (doctors, reasons, symptoms = "") => {
  if (reasons.length === 1 && reasons[0] === "Follow-up Consultation") return doctors;

  const otherText = reasons.includes("Other") ? String(symptoms).toLowerCase() : "";
  const specialtyKeywords = [
    ...GENERAL_CARE_SPECIALTIES,
    ...reasons.flatMap((reason) => SPECIALTIES_BY_REASON[reason] || []),
  ];

  if (reasons.includes("Other")) {
    if (/heart|chest|palpitation|cardiac/.test(otherText)) specialtyKeywords.push("cardiolog");
    if (/skin|rash|acne|itch/.test(otherText)) specialtyKeywords.push("dermatolog", "skin");
    if (/joint|bone|muscle|back pain|body pain/.test(otherText)) specialtyKeywords.push("orthop", "rheumat", "pain medicine");
    if (/stomach|abdominal|digestive|bowel/.test(otherText)) specialtyKeywords.push("gastroenter", "digestive");
    if (/headache|migraine|seizure|nerve/.test(otherText)) specialtyKeywords.push("neurolog");
  }

  return doctors.filter((doctor) => {
    const specialization = String(doctor.specialization || "").toLowerCase();
    return specialtyKeywords.some((keyword) => specialization.includes(keyword));
  });
};

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
const CONSULTATION_OPTIONS = [
  {
    value: "video",
    title: "Video Call Consultation",
    badge: "Video Call",
    icon: Video,
    description:
      "Consult with your doctor from the comfort of home through a secure video consultation.",
  },
  {
    value: "phone",
    title: "Phone Call Consultation",
    badge: "Phone Call",
    icon: Phone,
    description:
      "Speak with your doctor directly over a phone call from wherever you are.",
  },
  {
    value: "home-visit",
    title: "Home Visit Consultation",
    badge: "Home Visit",
    icon: Home,
    description:
      "Have the doctor visit you at home for a convenient in-person consultation.",
  },
  {
    value: "clinic",
    title: "Clinic Consultation",
    badge: "Clinic Visit",
    icon: MapPin,
    description:
      "Visit the doctor at the clinic for a face-to-face consultation.",
  },
];

const CONSULTATION_TYPE_LABELS = {
  video: "Video Call Consultation",
  phone: "Phone Call Consultation",
  "home-visit": "Home Visit Consultation",
  clinic: "Clinic Consultation",
  "in-person": "In-Person Consultation",
};

const VALID_CONSULTATION_TYPES = ["video", "phone", "home-visit", "clinic"];

const STEPS = [
  { id: 1, label: "Terms & Agreement" },
<<<<<<< HEAD
  { id: 2, label: "Appointment For" },
  { id: 3, label: "Health Concern" },
  { id: 4, label: "Consultation Type" },
  { id: 5, label: "Select Doctor" },
  { id: 6, label: "Date & Time" },
  { id: 7, label: "Review" },
];

const DEMO_DOCTOR = {
  _id: "demo-doctor-maya-sharma",
  name: "Dr. Maya Sharma",
  specialization: "General Physician",
  qualifications: "MBBS, MD",
  experience: 12,
  hospitalName: "MediMind Care Centre",
  consultationFee: 500,
  rating: "4.9",
  isDemo: true,
};

=======
  { id: 2, label: "Basic Information" },
  { id: 3, label: "Appointment For" },
  { id: 4, label: "Health Concern" },
  { id: 5, label: "Consultation Type" },
  { id: 6, label: "Select Doctor" },
  { id: 7, label: "Date & Time" },
  { id: 8, label: "Review" },
];

>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeGender = (value) => {
  const gender = String(value || "").trim().toLowerCase();
  return ["male", "female", "other"].includes(gender) ? gender : "";
};

const capitalize = (value = "") =>
  value ? value.charAt(0).toUpperCase() + value.slice(1) : "";

const getReasonId = (reason) =>
  `ba-reason-${reason.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const getConsultationLabel = (value) =>
  CONSULTATION_TYPE_LABELS[String(value || "").toLowerCase()] ||
  value ||
  "Not selected";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "DR";

const FIELD_IDS = {
  terms: "ba-terms",
  basicName: "ba-basic-name",
  basicAge: "ba-basic-age",
  basicGender: "ba-basic-gender",
  basicPhone: "ba-basic-phone",
  basicEmail: "ba-basic-email",
  recipientName: "ba-recipient-name",
  recipientAge: "ba-recipient-age",
  recipientGender: "ba-recipient-gender",
  recipientPhone: "ba-recipient-phone",
  recipientEmail: "ba-recipient-email",
  recipientRelationship: "ba-recipient-relationship",
  reason: "ba-reason-fever",
  symptoms: "ba-symptoms",
  consultationType: "ba-consult-type-video",
  doctorId: "ba-doctor-list",
  appointmentDate: "ba-appointment-date",
  appointmentTime: "ba-slots-list",
};

<<<<<<< HEAD
=======
const PHASE_ERRORS = {
  1: ["terms"],
  2: ["basicName", "basicAge", "basicGender", "basicPhone", "basicEmail"],
  3: [
    "recipientName",
    "recipientAge",
    "recipientGender",
    "recipientPhone",
    "recipientEmail",
    "recipientRelationship",
  ],
  4: ["reason", "symptoms"],
  5: ["consultationType"],
  6: ["doctorId"],
  7: ["appointmentDate", "appointmentTime"],
};

>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
const PHASE_FOR_ERROR = {
  terms: 1,
  basicName: 2,
  basicAge: 2,
  basicGender: 2,
  basicPhone: 2,
  basicEmail: 2,
<<<<<<< HEAD
  recipientName: 2,
  recipientAge: 2,
  recipientGender: 2,
  recipientPhone: 2,
  recipientEmail: 2,
  recipientRelationship: 2,
  reason: 3,
  symptoms: 3,
  consultationType: 4,
  doctorId: 5,
  appointmentDate: 6,
  appointmentTime: 6,
=======
  recipientName: 3,
  recipientAge: 3,
  recipientGender: 3,
  recipientPhone: 3,
  recipientEmail: 3,
  recipientRelationship: 3,
  reason: 4,
  symptoms: 4,
  consultationType: 5,
  doctorId: 6,
  appointmentDate: 7,
  appointmentTime: 7,
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
};

const PhaseHeading = ({ kicker, title, description }) => (
  <div className="ba-phase-heading">
    <span className="ba-step-kicker">{kicker}</span>
    <h2>{title}</h2>
    {description && <p className="ba-phase-desc">{description}</p>}
  </div>
);

const FieldError = ({ id, message }) =>
  message ? (
    <p id={id} className="ba-field-error" role="alert">
      <AlertCircle size={14} />
      <span>{message}</span>
    </p>
  ) : null;

export default function BookAppointment() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const basicEditedRef = useRef(false);

  const [phase, setPhase] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
<<<<<<< HEAD
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  const [createdAppointment, setCreatedAppointment] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const [doctorsError, setDoctorsError] = useState("");
  const [doctorsRefreshKey, setDoctorsRefreshKey] = useState(0);

  const [slots, setSlots] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");

  const [formData, setFormData] = useState({
    selectedService: location.state?.selectedService || null,
    termsAccepted: false,
    basicInfo: {
      name: user?.name || "",
      age: user?.age ?? "",
      gender: normalizeGender(user?.gender),
      phone: user?.phone || "",
      email: user?.email || "",
    },
    bookingFor: "myself",
    recipient: {
      name: "",
      age: "",
      gender: "",
      phone: "",
      email: "",
      relationship: "",
    },
    reasons: [],
    symptoms: "",
    consultationType: "",
    doctorId: "",
    doctor: null,
    appointmentDate: "",
    appointmentTime: "",
  });

  // Load the latest patient profile details for the basic information step
  useEffect(() => {
    let active = true;

    const loadPatientProfile = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        if (active) setProfileLoading(false);
        return;
      }

      try {
        const response = await axios.get(`${API_BASE}/api/profile/patient`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const patient = response.data?.patient || response.data?.user;

        if (active && patient && !basicEditedRef.current) {
          setFormData((prev) => ({
            ...prev,
            basicInfo: {
              name: patient.name || prev.basicInfo.name || "",
              age: patient.age ?? prev.basicInfo.age ?? "",
              gender:
                normalizeGender(patient.gender) || prev.basicInfo.gender || "",
              phone: patient.phone || prev.basicInfo.phone || "",
              email: patient.email || prev.basicInfo.email || "",
            },
          }));
        }
      } catch (error) {
        console.warn("Could not load patient profile details:", error);
      } finally {
        if (active) setProfileLoading(false);
      }
    };

    loadPatientProfile();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [phase]);

  // Fetch doctors when the doctor selection step is active
  useEffect(() => {
<<<<<<< HEAD
    if (phase !== 5 || !formData.consultationType) return;
=======
    if (phase !== 6 || !formData.consultationType) return;
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7

    let active = true;

    const fetchDoctors = async () => {
      setDoctorsLoading(true);
      setDoctorsError("");
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${API_BASE}/api/appointments/doctors`, {
<<<<<<< HEAD
          params: {
            consultationType: formData.consultationType,
            availability: "all",
          },
=======
          params: { consultationType: formData.consultationType },
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!active) return;

        if (response.data.success) {
<<<<<<< HEAD
          const availableDoctors = response.data.doctors || [];
          setDoctors(getRelevantDoctors(availableDoctors, formData.reasons, formData.symptoms));
        } else {
          setDoctors(getRelevantDoctors([DEMO_DOCTOR], formData.reasons, formData.symptoms));
=======
          setDoctors(response.data.doctors || []);
        } else {
          setDoctorsError("Unable to load doctors right now.");
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        }
      } catch (error) {
        console.error("Error fetching doctors:", error);
        if (active) {
<<<<<<< HEAD
          setDoctors(getRelevantDoctors([DEMO_DOCTOR], formData.reasons, formData.symptoms));
=======
          setDoctorsError("Unable to load doctors right now. Please try again.");
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        }
      } finally {
        if (active) setDoctorsLoading(false);
      }
    };

    fetchDoctors();
    return () => {
      active = false;
    };
<<<<<<< HEAD
  }, [phase, formData.consultationType, formData.reasons, formData.symptoms, doctorsRefreshKey]);
=======
  }, [phase, formData.consultationType, doctorsRefreshKey]);
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7

  // Fetch time slots for the selected doctor and date
  useEffect(() => {
    if (
<<<<<<< HEAD
      phase !== 6 ||
=======
      phase !== 7 ||
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      !formData.doctorId ||
      !formData.appointmentDate ||
      !formData.consultationType
    ) {
      return;
    }

    let active = true;

<<<<<<< HEAD
    const selectedDate = parseDateString(formData.appointmentDate);
    if (selectedDate && [0, 6].includes(selectedDate.getDay())) {
      setSlots([]);
      setSlotsError("");
      setSlotsLoading(false);
      return () => {
        active = false;
      };
    }

    if (formData.doctor?.isDemo) {
      setSlots([
        { startTime: "09:00", endTime: "09:30", isBooked: false },
        { startTime: "10:00", endTime: "10:30", isBooked: false },
        { startTime: "11:00", endTime: "11:30", isBooked: false },
        { startTime: "14:00", endTime: "14:30", isBooked: false },
        { startTime: "15:00", endTime: "15:30", isBooked: false },
        { startTime: "16:00", endTime: "16:30", isBooked: false },
      ]);
      setSlotsError("");
      setSlotsLoading(false);
      return () => {
        active = false;
      };
    }

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    const fetchSlots = async () => {
      setSlotsLoading(true);
      setSlotsError("");
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${API_BASE}/api/appointments/slots`, {
          params: {
            doctorId: formData.doctorId,
            date: formData.appointmentDate,
            consultationType: formData.consultationType,
          },
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!active) return;

        if (response.data.success) {
          setSlots(response.data.slots || []);
        } else {
          setSlotsError("Unable to load time slots.");
        }
      } catch (error) {
        console.error("Error fetching slots:", error);
        if (active) {
          setSlotsError("Unable to load time slots. Please try another date.");
        }
      } finally {
        if (active) setSlotsLoading(false);
      }
    };

    fetchSlots();
    return () => {
      active = false;
    };
  }, [
    phase,
    formData.doctorId,
<<<<<<< HEAD
    formData.doctor,
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    formData.appointmentDate,
    formData.consultationType,
  ]);

  const clearError = (key) => {
    setErrors((prev) => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const clearErrors = (keys) => {
    setErrors((prev) => {
      const next = { ...prev };
      keys.forEach((key) => delete next[key]);
      return next;
    });
  };

  const scrollToField = (key) => {
    const id = FIELD_IDS[key];
    if (!id) return;

    const run = () => {
      const element = document.getElementById(id);
      if (!element) return;
      element.scrollIntoView({ behavior: "smooth", block: "center" });
      if (typeof element.focus === "function") {
        element.focus({ preventScroll: true });
      }
    };

    window.setTimeout(run, 80);
  };

  const focusFirstError = (newErrors) => {
    const firstKey = Object.keys(newErrors).find((key) => newErrors[key]);
    if (firstKey) scrollToField(firstKey);
  };

  const validateBasicInfo = () => {
    const nextErrors = {};
    const basic = formData.basicInfo;
    const name = String(basic.name || "").trim();
    const ageValue = String(basic.age ?? "").trim();
    const age = Number(ageValue);
    const phone = String(basic.phone || "").trim();
    const phoneDigits = phone.replace(/\D/g, "");
    const email = String(basic.email || "").trim();

    if (!name) {
      nextErrors.basicName = "Name is required";
    } else if (name.length > 100) {
      nextErrors.basicName = "Name must be under 100 characters";
    }

    if (!ageValue) {
      nextErrors.basicAge = "Age is required";
    } else if (!Number.isInteger(age) || age < 1 || age > 120) {
      nextErrors.basicAge = "Please enter a valid age between 1 and 120";
    }

    if (!normalizeGender(basic.gender)) {
      nextErrors.basicGender = "Please select your gender";
    }

    if (!phone || phoneDigits.length < 7 || phoneDigits.length > 15) {
      nextErrors.basicPhone = "Please enter a valid mobile number";
    }

    if (!email) {
      nextErrors.basicEmail = "Email address is required";
    } else if (!EMAIL_REGEX.test(email) || email.length > 254) {
      nextErrors.basicEmail = "Please enter a valid email address";
    }

    return nextErrors;
  };

  const validateRecipient = () => {
    const nextErrors = {};
    if (formData.bookingFor !== "someone-else") return nextErrors;

    const recipient = formData.recipient;
    const name = String(recipient.name || "").trim();
    const ageValue = String(recipient.age ?? "").trim();
    const age = Number(ageValue);
    const phone = String(recipient.phone || "").trim();
    const phoneDigits = phone.replace(/\D/g, "");
    const email = String(recipient.email || "").trim();
    const relationship = String(recipient.relationship || "").trim();

    if (!name) {
      nextErrors.recipientName = "Name is required";
    } else if (name.length > 100) {
      nextErrors.recipientName = "Name must be under 100 characters";
    }

    if (!ageValue) {
      nextErrors.recipientAge = "Age is required";
    } else if (!Number.isInteger(age) || age < 1 || age > 120) {
      nextErrors.recipientAge = "Please enter a valid age between 1 and 120";
    }

    if (!normalizeGender(recipient.gender)) {
      nextErrors.recipientGender = "Please select your gender";
    }

    if (!phone || phoneDigits.length < 7 || phoneDigits.length > 15) {
      nextErrors.recipientPhone = "Please enter a valid mobile number";
    }

    if (email && (!EMAIL_REGEX.test(email) || email.length > 254)) {
      nextErrors.recipientEmail = "Please enter a valid email address";
    }

    if (!relationship) {
      nextErrors.recipientRelationship = "Relationship is required";
    }

    return nextErrors;
  };

  const validateReasonStep = () => {
    const nextErrors = {};

    if (!formData.reasons.length) {
      nextErrors.reason = "Please select at least one reason for consultation";
    }

    if (
      formData.reasons.includes("Other") &&
      !String(formData.symptoms || "").trim()
    ) {
      nextErrors.symptoms = "Please describe your symptoms";
    }

    return nextErrors;
  };

  const validatePhase = (targetPhase) => {
    switch (targetPhase) {
      case 1:
        return formData.termsAccepted
          ? {}
          : { terms: "Please accept the terms and conditions" };
      case 2:
<<<<<<< HEAD
        return formData.bookingFor === "myself"
          ? {}
          : validateRecipient();
      case 3:
        return validateReasonStep();
      case 4:
        return VALID_CONSULTATION_TYPES.includes(formData.consultationType)
          ? {}
          : { consultationType: "Please select a consultation type" };
      case 5:
        return formData.doctorId ? {} : { doctorId: "Please select a doctor" };
      case 6: {
=======
        return validateBasicInfo();
      case 3:
        return validateRecipient();
      case 4:
        return validateReasonStep();
      case 5:
        return VALID_CONSULTATION_TYPES.includes(formData.consultationType)
          ? {}
          : { consultationType: "Please select a consultation type" };
      case 6:
        return formData.doctorId ? {} : { doctorId: "Please select a doctor" };
      case 7: {
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        const nextErrors = {};
        if (!formData.appointmentDate) {
          nextErrors.appointmentDate = "Please select an appointment date";
        } else if (formData.appointmentDate < getTodayString()) {
          nextErrors.appointmentDate = "Please select a valid appointment date";
        }
        if (!formData.appointmentTime) {
          nextErrors.appointmentTime = "Please select a time slot";
        }
        return nextErrors;
      }
      default:
        return {};
    }
  };

  const validateAll = () => {
    const allErrors = {};
<<<<<<< HEAD
    for (let step = 1; step <= 6; step += 1) {
=======
    for (let step = 1; step <= 7; step += 1) {
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      const stepErrors = validatePhase(step);
      Object.assign(allErrors, stepErrors);
    }
    return allErrors;
  };

  const handleNextStep = () => {
    const stepErrors = validatePhase(phase);

    if (Object.keys(stepErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...stepErrors }));
      focusFirstError(stepErrors);
      return;
    }

    setErrors({});
<<<<<<< HEAD
    setPhase((prev) => Math.min(7, prev + 1));
=======
    setPhase((prev) => Math.min(8, prev + 1));
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  };

  const handlePreviousStep = () => {
    setErrors({});
    setSubmitError("");
    setPhase((prev) => Math.max(1, prev - 1));
  };

  const handleTermsChange = (checked) => {
    setFormData((prev) => ({ ...prev, termsAccepted: checked }));
    if (checked) clearError("terms");
  };

  const handleBasicChange = (field, value) => {
    basicEditedRef.current = true;
    const errorKey = {
      name: "basicName",
      age: "basicAge",
      gender: "basicGender",
      phone: "basicPhone",
      email: "basicEmail",
    }[field];

    setFormData((prev) => ({
      ...prev,
      basicInfo: { ...prev.basicInfo, [field]: value },
    }));
    if (errorKey) clearError(errorKey);
  };

  const handleBookingForChange = (value) => {
    setFormData((prev) => ({ ...prev, bookingFor: value }));
    if (value === "myself") {
      clearErrors([
        "recipientName",
        "recipientAge",
        "recipientGender",
        "recipientPhone",
        "recipientEmail",
        "recipientRelationship",
      ]);
    }
  };

  const handleRecipientChange = (field, value) => {
    const errorKey = {
      name: "recipientName",
      age: "recipientAge",
      gender: "recipientGender",
      phone: "recipientPhone",
      email: "recipientEmail",
      relationship: "recipientRelationship",
    }[field];

    setFormData((prev) => ({
      ...prev,
      recipient: { ...prev.recipient, [field]: value },
    }));
    if (errorKey) clearError(errorKey);
  };

  const handleReasonToggle = (value) => {
    const isSelected = formData.reasons.includes(value);
    const nextReasons = isSelected
      ? formData.reasons.filter((reason) => reason !== value)
      : [...formData.reasons, value];
    const hasOther = nextReasons.includes("Other");

    setFormData((prev) => ({
      ...prev,
      reasons: nextReasons,
      symptoms: hasOther ? prev.symptoms : "",
<<<<<<< HEAD
      doctorId: "",
      doctor: null,
      appointmentDate: "",
      appointmentTime: "",
    }));
    setDoctors([]);
    setSlots([]);
=======
    }));
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7

    if (nextReasons.length > 0) clearError("reason");
    if (!hasOther) clearError("symptoms");
  };

  const handleSymptomsChange = (value) => {
    setFormData((prev) => ({ ...prev, symptoms: value }));
    if (value.trim()) clearError("symptoms");
  };

  const handleConsultationTypeChange = (value) => {
    const nextValue = formData.consultationType === value ? "" : value;
    if (nextValue === formData.consultationType) return;

    setFormData((prev) => ({
      ...prev,
      consultationType: nextValue,
      doctorId: "",
      doctor: null,
      appointmentDate: "",
      appointmentTime: "",
    }));
    setDoctors([]);
    setSlots([]);
    clearErrors(["consultationType", "doctorId", "appointmentDate", "appointmentTime"]);
  };

  const handleDoctorSelect = (doctor) => {
    setFormData((prev) => ({
      ...prev,
      doctorId: doctor._id,
      doctor,
      appointmentDate: "",
      appointmentTime: "",
    }));
    setSlots([]);
    clearErrors(["doctorId", "appointmentDate", "appointmentTime"]);
  };

  const handleDateChange = (value) => {
<<<<<<< HEAD
    const selectedDate = parseDateString(value);
    if (selectedDate && [0, 6].includes(selectedDate.getDay())) return;
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    setFormData((prev) => ({
      ...prev,
      appointmentDate: value,
      appointmentTime: "",
    }));
    clearErrors(["appointmentDate", "appointmentTime"]);
    if (!value) {
      setSlots([]);
      setSlotsError("");
    }
  };

  const handleTimeSelect = (time) => {
    setFormData((prev) => ({ ...prev, appointmentTime: time }));
    clearError("appointmentTime");
  };

  const handleConfirmBooking = async () => {
    const allErrors = validateAll();
    if (Object.keys(allErrors).length > 0) {
      const firstKey = Object.keys(allErrors)[0];
      const targetPhase = PHASE_FOR_ERROR[firstKey];
      setErrors(allErrors);
      if (targetPhase && targetPhase !== phase) {
        setPhase(targetPhase);
        window.setTimeout(() => focusFirstError(allErrors), 160);
      } else {
        focusFirstError(allErrors);
      }
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      const token = localStorage.getItem("token");
      const payload = new FormData();
      const basic = formData.basicInfo;
      const recipient = formData.recipient;
      const isSomeoneElse = formData.bookingFor === "someone-else";

      const patientDetailsPayload = isSomeoneElse
        ? {
            name: recipient.name.trim(),
            age: Number(recipient.age),
            gender: normalizeGender(recipient.gender),
            phone: recipient.phone.trim(),
            email: recipient.email.trim(),
            relationship: recipient.relationship.trim(),
          }
        : {
            name: basic.name.trim(),
            age: Number(basic.age),
            gender: normalizeGender(basic.gender),
            phone: basic.phone.trim(),
            email: basic.email.trim(),
            relationship: "",
          };

      const primaryReason = formData.reasons.includes("Other")
        ? "Other"
        : formData.reasons[0] || "";
      const basicInfoPayload = {
        fullName: basic.name.trim(),
        age: Number(basic.age),
        gender: normalizeGender(basic.gender),
        mobileNumber: basic.phone.trim(),
        emailAddress: basic.email.trim(),
        appointmentReason: primaryReason,
        appointmentReasons: formData.reasons,
      };

      payload.append(
        "consultationService",
        formData.selectedService?.name || "Standard Consultation"
      );
      payload.append("consultationType", formData.consultationType);
      payload.append("bookingFor", formData.bookingFor);
      payload.append("patientDetails", JSON.stringify(patientDetailsPayload));
      payload.append("basicInfo", JSON.stringify(basicInfoPayload));
      payload.append("reasons", JSON.stringify(formData.reasons));
      payload.append("reason", primaryReason);
      payload.append(
        "symptoms",
        formData.reasons.includes("Other") ? formData.symptoms.trim() : ""
      );
      payload.append(
        "location",
        JSON.stringify({
          country: "India",
          state: "",
          city: "",
          areaOrPincode: "",
          fullAddress: "",
          landmark: "",
        })
      );
      payload.append("appointmentDate", formData.appointmentDate);
      payload.append("appointmentTime", formData.appointmentTime);
      payload.append("doctorId", formData.doctorId);
      payload.append(
        "consultationFee",
        String(formData.doctor?.consultationFee ?? 500)
      );
      payload.append("additionalCharges", "0");
      payload.append("termsAccepted", "true");

      const response = await axios.post(`${API_BASE}/api/appointments`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.data.success) {
        setCreatedAppointment(response.data.appointment);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setSubmitError(
          response.data.message || "Failed to create appointment. Please try again."
        );
      }
    } catch (error) {
      console.error("Error creating appointment:", error);
      setSubmitError(
        error.response?.data?.message ||
          "Failed to create appointment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

<<<<<<< HEAD
  const handleProceedToPayment = () => {
    const confirmed = window.confirm(
      "Are you sure you want to proceed with the payment using Razorpay?"
    );
    if (confirmed) setPaymentConfirmed(true);
  };

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  const renderCurrentPhase = () => {
    switch (phase) {
      case 1:
        return (
<<<<<<< HEAD
          <div className="ba-phase" key={phase}>
=======
          <div className="ba-phase">
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
            <PhaseHeading
              kicker="Step 1 • Terms & Agreement"
              title="Terms & Agreement"
              description="Please review and accept the consultation terms before continuing."
            />

            <div className="ba-agreement-box">
              <div className="ba-agreement-text">
                <p>
                  By booking an appointment on MediMind-AI, you agree to provide
                  accurate personal and health information for your consultation.
                </p>
                <p>
                  You understand that online consultations are not a substitute for
                  emergency care. In case of a medical emergency, please visit the
                  nearest hospital immediately.
                </p>
                <p>
                  You consent to sharing your appointment and consultation details
                  with your selected doctor for the purpose of providing care.
                </p>
                <p>
                  You agree to the MediMind-AI Terms of Service and Privacy Policy.
                </p>
              </div>

              <label
                htmlFor="ba-terms"
                className={`ba-checkbox ${errors.terms ? "has-error" : ""}`}
              >
                <input
                  id="ba-terms"
                  type="checkbox"
                  checked={formData.termsAccepted}
                  onChange={(event) => handleTermsChange(event.target.checked)}
                  aria-invalid={Boolean(errors.terms)}
                  aria-describedby={errors.terms ? "ba-terms-error" : undefined}
                />
                <span>I have read and agree to the Terms & Agreement</span>
              </label>

              <FieldError id="ba-terms-error" message={errors.terms} />
            </div>
          </div>
        );

      case 2:
        return (
<<<<<<< HEAD
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 2 • Appointment For"
=======
          <div className="ba-phase">
            <PhaseHeading
              kicker="Step 2 • Basic Information"
              title="Basic Information"
              description="Confirm your contact details for this appointment. We've prefilled what we have from your profile."
            />

            {profileLoading && (
              <div className="ba-profile-loading" role="status">
                <Loader size={16} className="spinner" />
                <span>Loading your profile details...</span>
              </div>
            )}

            <div className="ba-form-grid">
              <div className={`ba-field ${errors.basicName ? "has-error" : ""}`}>
                <label htmlFor="ba-basic-name">
                  Patient Name <span className="ba-required">*</span>
                </label>
                <input
                  id="ba-basic-name"
                  type="text"
                  value={formData.basicInfo.name}
                  onChange={(event) =>
                    handleBasicChange("name", event.target.value)
                  }
                  placeholder="Enter your full name"
                  autoComplete="name"
                  className={errors.basicName ? "ba-input-error" : ""}
                  aria-invalid={Boolean(errors.basicName)}
                  aria-describedby={
                    errors.basicName ? "ba-basic-name-error" : undefined
                  }
                />
                <FieldError
                  id="ba-basic-name-error"
                  message={errors.basicName}
                />
              </div>

              <div className={`ba-field ${errors.basicAge ? "has-error" : ""}`}>
                <label htmlFor="ba-basic-age">
                  Age <span className="ba-required">*</span>
                </label>
                <input
                  id="ba-basic-age"
                  type="number"
                  min="1"
                  max="120"
                  step="1"
                  value={formData.basicInfo.age}
                  onChange={(event) =>
                    handleBasicChange("age", event.target.value)
                  }
                  placeholder="Enter your age"
                  className={errors.basicAge ? "ba-input-error" : ""}
                  aria-invalid={Boolean(errors.basicAge)}
                  aria-describedby={
                    errors.basicAge ? "ba-basic-age-error" : undefined
                  }
                />
                <FieldError id="ba-basic-age-error" message={errors.basicAge} />
              </div>

              <div
                className={`ba-field ${errors.basicGender ? "has-error" : ""}`}
              >
                <label htmlFor="ba-basic-gender">
                  Gender <span className="ba-required">*</span>
                </label>
                <select
                  id="ba-basic-gender"
                  value={formData.basicInfo.gender}
                  onChange={(event) =>
                    handleBasicChange("gender", event.target.value)
                  }
                  className={errors.basicGender ? "ba-input-error" : ""}
                  aria-invalid={Boolean(errors.basicGender)}
                  aria-describedby={
                    errors.basicGender ? "ba-basic-gender-error" : undefined
                  }
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
                <FieldError
                  id="ba-basic-gender-error"
                  message={errors.basicGender}
                />
              </div>

              <div
                className={`ba-field ${errors.basicPhone ? "has-error" : ""}`}
              >
                <label htmlFor="ba-basic-phone">
                  Mobile Number <span className="ba-required">*</span>
                </label>
                <input
                  id="ba-basic-phone"
                  type="tel"
                  value={formData.basicInfo.phone}
                  onChange={(event) =>
                    handleBasicChange("phone", event.target.value)
                  }
                  placeholder="Enter your mobile number"
                  autoComplete="tel"
                  className={errors.basicPhone ? "ba-input-error" : ""}
                  aria-invalid={Boolean(errors.basicPhone)}
                  aria-describedby={
                    errors.basicPhone ? "ba-basic-phone-error" : undefined
                  }
                />
                <FieldError
                  id="ba-basic-phone-error"
                  message={errors.basicPhone}
                />
              </div>

              <div
                className={`ba-field ba-field-full ${errors.basicEmail ? "has-error" : ""}`}
              >
                <label htmlFor="ba-basic-email">
                  Email Address <span className="ba-required">*</span>
                </label>
                <input
                  id="ba-basic-email"
                  type="email"
                  value={formData.basicInfo.email}
                  onChange={(event) =>
                    handleBasicChange("email", event.target.value)
                  }
                  placeholder="Enter your email address"
                  autoComplete="email"
                  className={errors.basicEmail ? "ba-input-error" : ""}
                  aria-invalid={Boolean(errors.basicEmail)}
                  aria-describedby={
                    errors.basicEmail ? "ba-basic-email-error" : undefined
                  }
                />
                <FieldError
                  id="ba-basic-email-error"
                  message={errors.basicEmail}
                />
              </div>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="ba-phase">
            <PhaseHeading
              kicker="Step 3 • Appointment For"
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
              title="Who is this appointment for?"
              description="Let us know whether you are booking this consultation for yourself or for someone else."
            />

            <div
              className="ba-selection-cards"
              role="group"
              aria-label="Who is this appointment for?"
            >
              <button
                type="button"
                id="ba-booking-for-myself"
                className={`ba-selection-card ba-booking-card ${
                  formData.bookingFor === "myself" ? "selected" : ""
                }`}
                onClick={() => handleBookingForChange("myself")}
                aria-pressed={formData.bookingFor === "myself"}
              >
                <span className="ba-selection-icon">
                  <User size={24} />
                </span>
                <h3>Myself</h3>
                <p>Use the details from my patient profile for this appointment.</p>
                {formData.bookingFor === "myself" && (
                  <span className="ba-selected-check" aria-hidden="true">
                    <Check size={14} />
                  </span>
                )}
              </button>

              <button
                type="button"
                id="ba-booking-for-someone-else"
                className={`ba-selection-card ba-booking-card ${
                  formData.bookingFor === "someone-else" ? "selected" : ""
                }`}
                onClick={() => handleBookingForChange("someone-else")}
                aria-pressed={formData.bookingFor === "someone-else"}
              >
                <span className="ba-selection-icon">
                  <Users size={24} />
                </span>
                <h3>Someone Else</h3>
                <p>Book for a family member or another person.</p>
                {formData.bookingFor === "someone-else" && (
                  <span className="ba-selected-check" aria-hidden="true">
                    <Check size={14} />
                  </span>
                )}
              </button>
            </div>

<<<<<<< HEAD
            {formData.bookingFor === "someone-else" && (
=======
            {formData.bookingFor === "myself" ? (
              <div className="ba-profile-summary">
                <div className="ba-profile-summary-header">
                  <Heart size={18} />
                  <div>
                    <h3>Your Profile Information</h3>
                    <p>
                      This information is used automatically for your appointment.
                    </p>
                  </div>
                </div>
                <div className="ba-summary-grid">
                  <div>
                    <span>Full Name</span>
                    <strong>{formData.basicInfo.name || "Not provided"}</strong>
                  </div>
                  <div>
                    <span>Age</span>
                    <strong>
                      {formData.basicInfo.age
                        ? `${formData.basicInfo.age} years`
                        : "Not provided"}
                    </strong>
                  </div>
                  <div>
                    <span>Gender</span>
                    <strong>
                      {formData.basicInfo.gender
                        ? capitalize(formData.basicInfo.gender)
                        : "Not provided"}
                    </strong>
                  </div>
                  <div>
                    <span>Mobile Number</span>
                    <strong>{formData.basicInfo.phone || "Not provided"}</strong>
                  </div>
                  <div>
                    <span>Email Address</span>
                    <strong>{formData.basicInfo.email || "Not provided"}</strong>
                  </div>
                </div>
              </div>
            ) : (
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
              <div className="ba-recipient-card">
                <h3>Patient / Recipient Details</h3>
                <p className="ba-recipient-desc">
                  The appointment will remain linked to your account, and these
                  details identify the person receiving the consultation.
                </p>

                <div className="ba-form-grid">
                  <div
                    className={`ba-field ${errors.recipientName ? "has-error" : ""}`}
                  >
                    <label htmlFor="ba-recipient-name">
                      Full Name <span className="ba-required">*</span>
                    </label>
                    <input
                      id="ba-recipient-name"
                      type="text"
                      value={formData.recipient.name}
                      onChange={(event) =>
                        handleRecipientChange("name", event.target.value)
                      }
                      placeholder="Enter full name"
                      className={errors.recipientName ? "ba-input-error" : ""}
                      aria-invalid={Boolean(errors.recipientName)}
                      aria-describedby={
                        errors.recipientName
                          ? "ba-recipient-name-error"
                          : undefined
                      }
                    />
                    <FieldError
                      id="ba-recipient-name-error"
                      message={errors.recipientName}
                    />
                  </div>

                  <div
                    className={`ba-field ${errors.recipientAge ? "has-error" : ""}`}
                  >
                    <label htmlFor="ba-recipient-age">
                      Age <span className="ba-required">*</span>
                    </label>
                    <input
                      id="ba-recipient-age"
                      type="number"
                      min="1"
                      max="120"
                      step="1"
                      value={formData.recipient.age}
                      onChange={(event) =>
                        handleRecipientChange("age", event.target.value)
                      }
                      placeholder="Enter age"
                      className={errors.recipientAge ? "ba-input-error" : ""}
                      aria-invalid={Boolean(errors.recipientAge)}
                      aria-describedby={
                        errors.recipientAge
                          ? "ba-recipient-age-error"
                          : undefined
                      }
                    />
                    <FieldError
                      id="ba-recipient-age-error"
                      message={errors.recipientAge}
                    />
                  </div>

                  <div
                    className={`ba-field ${errors.recipientGender ? "has-error" : ""}`}
                  >
                    <label htmlFor="ba-recipient-gender">
                      Gender <span className="ba-required">*</span>
                    </label>
                    <select
                      id="ba-recipient-gender"
                      value={formData.recipient.gender}
                      onChange={(event) =>
                        handleRecipientChange("gender", event.target.value)
                      }
                      className={
                        errors.recipientGender ? "ba-input-error" : ""
                      }
                      aria-invalid={Boolean(errors.recipientGender)}
                      aria-describedby={
                        errors.recipientGender
                          ? "ba-recipient-gender-error"
                          : undefined
                      }
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                    <FieldError
                      id="ba-recipient-gender-error"
                      message={errors.recipientGender}
                    />
                  </div>

                  <div
                    className={`ba-field ${errors.recipientPhone ? "has-error" : ""}`}
                  >
                    <label htmlFor="ba-recipient-phone">
                      Mobile Number <span className="ba-required">*</span>
                    </label>
                    <input
                      id="ba-recipient-phone"
                      type="tel"
                      value={formData.recipient.phone}
                      onChange={(event) =>
                        handleRecipientChange("phone", event.target.value)
                      }
                      placeholder="Enter mobile number"
                      className={errors.recipientPhone ? "ba-input-error" : ""}
                      aria-invalid={Boolean(errors.recipientPhone)}
                      aria-describedby={
                        errors.recipientPhone
                          ? "ba-recipient-phone-error"
                          : undefined
                      }
                    />
                    <FieldError
                      id="ba-recipient-phone-error"
                      message={errors.recipientPhone}
                    />
                  </div>

                  <div
                    className={`ba-field ${errors.recipientEmail ? "has-error" : ""}`}
                  >
                    <label htmlFor="ba-recipient-email">
                      Email Address <span className="ba-optional">(Optional)</span>
                    </label>
                    <input
                      id="ba-recipient-email"
                      type="email"
                      value={formData.recipient.email}
                      onChange={(event) =>
                        handleRecipientChange("email", event.target.value)
                      }
                      placeholder="Enter email address"
                      className={errors.recipientEmail ? "ba-input-error" : ""}
                      aria-invalid={Boolean(errors.recipientEmail)}
                      aria-describedby={
                        errors.recipientEmail
                          ? "ba-recipient-email-error"
                          : undefined
                      }
                    />
                    <FieldError
                      id="ba-recipient-email-error"
                      message={errors.recipientEmail}
                    />
                  </div>

                  <div
                    className={`ba-field ${errors.recipientRelationship ? "has-error" : ""}`}
                  >
                    <label htmlFor="ba-recipient-relationship">
                      Relationship with You <span className="ba-required">*</span>
                    </label>
                    <input
                      id="ba-recipient-relationship"
                      type="text"
                      value={formData.recipient.relationship}
                      onChange={(event) =>
                        handleRecipientChange("relationship", event.target.value)
                      }
                      placeholder="e.g., Spouse, Parent, Child"
                      className={
                        errors.recipientRelationship ? "ba-input-error" : ""
                      }
                      aria-invalid={Boolean(errors.recipientRelationship)}
                      aria-describedby={
                        errors.recipientRelationship
                          ? "ba-recipient-relationship-error"
                          : undefined
                      }
                    />
                    <FieldError
                      id="ba-recipient-relationship-error"
                      message={errors.recipientRelationship}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        );

<<<<<<< HEAD
      case 3:
        return (
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 3 • Health Concern"
=======
      case 4:
        return (
          <div className="ba-phase">
            <PhaseHeading
              kicker="Step 4 • Health Concern"
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
              title="What is the main reason for your consultation?"
              description="Select one or more options that best describe the reason for today's visit."
            />

            <div
              className={`ba-options-grid ${errors.reason ? "has-error" : ""}`}
              role="group"
              aria-label="Main reason for consultation"
              aria-invalid={Boolean(errors.reason)}
              aria-describedby={errors.reason ? "ba-reason-error" : undefined}
            >
              {REASON_OPTIONS.map((option) => {
                const optionId = getReasonId(option);
                const selected = formData.reasons.includes(option);

                return (
                  <label
                    key={option}
                    htmlFor={optionId}
                    className={`ba-option-card ${selected ? "selected" : ""}`}
                  >
                    <input
                      id={optionId}
                      type="checkbox"
                      name="consultation-reason"
                      value={option}
                      checked={selected}
                      onChange={() => handleReasonToggle(option)}
                      className="ba-option-input"
                      aria-invalid={Boolean(errors.reason)}
                    />
                    <span className="ba-option-check" aria-hidden="true">
                      <Check size={13} strokeWidth={3} />
                    </span>
                    <span className="ba-option-label">{option}</span>
                  </label>
                );
              })}
            </div>

            <FieldError id="ba-reason-error" message={errors.reason} />

            {formData.reasons.includes("Other") && (
              <div
                className={`ba-field ba-other-field ${errors.symptoms ? "has-error" : ""}`}
              >
                <label htmlFor="ba-symptoms">
                  Describe Your Symptoms <span className="ba-required">*</span>
                </label>
                <textarea
                  id="ba-symptoms"
                  rows={4}
                  value={formData.symptoms}
                  onChange={(event) =>
                    handleSymptomsChange(event.target.value)
                  }
                  placeholder="Please describe your symptoms or reason for consultation."
                  className={errors.symptoms ? "ba-input-error" : ""}
                  aria-invalid={Boolean(errors.symptoms)}
                  aria-describedby={
                    errors.symptoms ? "ba-symptoms-error" : undefined
                  }
                />
                <FieldError
                  id="ba-symptoms-error"
                  message={errors.symptoms}
                />
              </div>
            )}
          </div>
        );

<<<<<<< HEAD
      case 4:
        return (
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 4 • Consultation Type"
=======
      case 5:
        return (
          <div className="ba-phase">
            <PhaseHeading
              kicker="Step 5 • Consultation Type"
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
              title="How would you like to consult?"
              description="Choose how you would prefer to consult with your doctor."
            />

            <div
              className={`ba-consultation-cards ${errors.consultationType ? "has-error" : ""}`}
              role="group"
              aria-label="Consultation type"
              aria-invalid={Boolean(errors.consultationType)}
              aria-describedby={
                errors.consultationType ? "ba-consultation-type-error" : undefined
              }
            >
              {CONSULTATION_OPTIONS.map((option) => {
                const inputId = `ba-consult-type-${option.value}`;
                const selected = formData.consultationType === option.value;
                const OptionIcon = option.icon;

                return (
                  <label
                    key={option.value}
                    htmlFor={inputId}
                    className={`ba-consultation-card ${
                      selected ? "selected" : ""
                    }`}
                  >
                    <input
                      id={inputId}
                      type="checkbox"
                      name="consultation-type"
                      value={option.value}
                      checked={selected}
                      onChange={() =>
                        handleConsultationTypeChange(option.value)
                      }
                      className="ba-consult-card-input"
                      aria-invalid={Boolean(errors.consultationType)}
                    />
                    <span className="ba-consultation-icon" aria-hidden="true">
                      <OptionIcon size={26} />
                    </span>
                    <span className="ba-badge">{option.badge}</span>
                    <h3>{option.title}</h3>
                    <p>{option.description}</p>
                    <span
                      className="ba-option-check ba-consult-check"
                      aria-hidden="true"
                    >
                      <Check size={13} strokeWidth={3} />
                    </span>
                  </label>
                );
              })}
            </div>

            <FieldError
              id="ba-consultation-type-error"
              message={errors.consultationType}
            />

            {formData.consultationType === "video" && (
              <div className="ba-video-note" role="status">
                <Video size={18} />
                <span>
                  This appointment is marked as a Video Call Consultation. Secure
                  joining details will be shared once available — no video link is
                  created during booking.
                </span>
              </div>
            )}
          </div>
        );

<<<<<<< HEAD
      case 5:
        return (
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 5 • Select Doctor"
=======
      case 6:
        return (
          <div className="ba-phase">
            <PhaseHeading
              kicker="Step 6 • Select Doctor"
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
              title="Choose your doctor"
              description={`Showing available doctors for ${getConsultationLabel(
                formData.consultationType
              )}.`}
            />

            {doctorsLoading ? (
              <div className="ba-loading" role="status">
                <Loader size={24} className="spinner" />
                <p>Loading available doctors...</p>
              </div>
            ) : doctorsError ? (
              <div className="ba-error" role="alert">
                <AlertCircle size={18} />
                <div>
                  <p>{doctorsError}</p>
                  <button
                    type="button"
                    className="ba-retry-btn"
                    onClick={() => setDoctorsRefreshKey((prev) => prev + 1)}
                  >
                    Try Again
                  </button>
                </div>
              </div>
            ) : doctors.length === 0 ? (
              <div className="ba-info-box">
                <p>
<<<<<<< HEAD
                  No available doctors match the selected health concern.
                  Please try a different concern or check again later.
=======
                  No doctors are currently available for this consultation type.
                  Please try another consultation type.
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
                </p>
              </div>
            ) : (
              <div
                id="ba-doctor-list"
                tabIndex={-1}
                className={`ba-doctors-grid ${
                  errors.doctorId ? "has-error" : ""
                }`}
              >
                {doctors.map((doctor) => {
                  const selected = formData.doctorId === doctor._id;
                  const doctorId = `ba-doctor-${doctor._id}`;

                  return (
                    <label
                      key={doctor._id}
                      htmlFor={doctorId}
                      className={`ba-doctor-card ${
                        selected ? "selected" : ""
                      }`}
                    >
                      <span className="ba-doctor-avatar" aria-hidden="true">
                        {getInitials(doctor.name)}
                      </span>
                      <div className="ba-doctor-info">
                        <h3>{doctor.name}</h3>
<<<<<<< HEAD
                        {doctor.isDemo && <span className="ba-demo-badge">Demo profile · sample listing</span>}
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
                        {doctor.specialization && (
                          <p className="ba-specialization">
                            {doctor.specialization}
                          </p>
                        )}
                        {doctor.experience !== undefined &&
                          doctor.experience !== null &&
                          doctor.experience !== "" && (
                            <p className="ba-experience">
                              {doctor.experience} years experience
                            </p>
                          )}
                        {doctor.hospitalName && (
                          <p className="ba-experience">{doctor.hospitalName}</p>
                        )}
                        <p className="ba-fee">
                          ₹{doctor.consultationFee ?? 0} consultation fee
                        </p>
                        {doctor.rating ? (
                          <p className="ba-rating">★ {doctor.rating}</p>
                        ) : null}
                      </div>
                      <div className="ba-doctor-select">
                        <input
                          id={doctorId}
                          type="radio"
                          name="doctor"
                          value={doctor._id}
                          checked={selected}
                          onChange={() => handleDoctorSelect(doctor)}
                          aria-invalid={Boolean(errors.doctorId)}
                        />
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            <FieldError id="ba-doctor-error" message={errors.doctorId} />
          </div>
        );

<<<<<<< HEAD
      case 6:
        return (
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 6 • Date & Time"
=======
      case 7:
        return (
          <div className="ba-phase">
            <PhaseHeading
              kicker="Step 7 • Date & Time"
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
              title="Select date and time"
              description={`Choose a convenient date and time with ${
                formData.doctor?.name || "your selected doctor"
              }.`}
            />

            <div
              className={`ba-field ba-date-field ${errors.appointmentDate ? "has-error" : ""}`}
            >
              <label htmlFor="ba-appointment-date">
                Appointment Date <span className="ba-required">*</span>
              </label>
              <DatePicker
                id="ba-appointment-date"
                value={formData.appointmentDate}
                onChange={handleDateChange}
                min={getTodayString()}
<<<<<<< HEAD
                disableWeekends
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
                placeholder="DD/MM/YYYY"
                ariaLabel="Appointment date"
                ariaInvalid={Boolean(errors.appointmentDate)}
                ariaDescribedBy={
                  errors.appointmentDate ? "ba-appointment-date-error" : undefined
                }
              />
              <FieldError
                id="ba-appointment-date-error"
                message={errors.appointmentDate}
              />
            </div>

            {!formData.appointmentDate ? (
              <div className="ba-info-box">
                <p>Select a date to view available time slots.</p>
              </div>
            ) : slotsLoading ? (
              <div className="ba-loading" role="status">
                <Loader size={24} className="spinner" />
                <p>Loading available time slots...</p>
              </div>
            ) : slotsError ? (
              <div className="ba-error" role="alert">
                <AlertCircle size={18} />
                <span>{slotsError}</span>
              </div>
            ) : slots.length === 0 ? (
              <div id="ba-slots-list" tabIndex={-1} className="ba-info-box">
                <p>
                  No time slots are available for this date. Please choose another
                  date.
                </p>
              </div>
            ) : (
              <div
                className={`ba-field ${errors.appointmentTime ? "has-error" : ""}`}
              >
                <label id="ba-time-slots-label">
                  Available Time Slots <span className="ba-required">*</span>
                </label>
                <div
                  id="ba-slots-list"
                  tabIndex={-1}
                  className="ba-slots-grid"
                  role="group"
                  aria-labelledby="ba-time-slots-label"
                  aria-invalid={Boolean(errors.appointmentTime)}
                  aria-describedby={
                    errors.appointmentTime
                      ? "ba-appointment-time-error"
                      : undefined
                  }
                >
                  {slots.map((slot, index) => {
                    const selected =
                      formData.appointmentTime === slot.startTime;
                    const slotLabel = slot.endTime
                      ? `${slot.startTime} - ${slot.endTime}`
                      : slot.startTime;

                    return (
                      <button
                        key={`${slot.startTime}-${index}`}
                        type="button"
                        className={`ba-slot-btn ${selected ? "selected" : ""}`}
                        disabled={slot.isBooked}
                        onClick={() => handleTimeSelect(slot.startTime)}
                        aria-pressed={selected}
                      >
                        {slotLabel}
                      </button>
                    );
                  })}
                </div>
                <FieldError
                  id="ba-appointment-time-error"
                  message={errors.appointmentTime}
                />
              </div>
            )}
          </div>
        );

<<<<<<< HEAD
      case 7: {
=======
      case 8: {
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        const isSomeoneElse = formData.bookingFor === "someone-else";
        const recipient = formData.recipient;
        const basic = formData.basicInfo;
        const consultationFee = formData.doctor?.consultationFee ?? 500;
        const serviceName =
          formData.selectedService?.name || "Standard Consultation";
        const consultationLabel = getConsultationLabel(
          formData.consultationType
        );

        return (
<<<<<<< HEAD
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 7 • Review & Confirm"
=======
          <div className="ba-phase">
            <PhaseHeading
              kicker="Step 8 • Review & Confirm"
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
              title="Review your appointment"
              description="Please check all details before confirming your booking."
            />

            {submitError && (
              <div className="ba-error" role="alert">
                <AlertCircle size={18} />
                <span>{submitError}</span>
              </div>
            )}

            <div className="ba-summary-section">
              <h4>Basic Information</h4>
              <div className="ba-summary-item">
                <span>Name</span>
                <strong>{basic.name || "—"}</strong>
              </div>
              <div className="ba-summary-item">
                <span>Age</span>
                <strong>{basic.age ? `${basic.age} years` : "—"}</strong>
              </div>
              <div className="ba-summary-item">
                <span>Gender</span>
                <strong>
                  {basic.gender ? capitalize(basic.gender) : "—"}
                </strong>
              </div>
              <div className="ba-summary-item">
                <span>Mobile Number</span>
                <strong>{basic.phone || "—"}</strong>
              </div>
              <div className="ba-summary-item">
                <span>Email Address</span>
                <strong>{basic.email || "—"}</strong>
              </div>
            </div>

            <div className="ba-summary-section">
              <h4>Who Is This Appointment For?</h4>
              <div className="ba-summary-item">
                <span>Booking For</span>
                <strong>{isSomeoneElse ? "Someone Else" : "Myself"}</strong>
              </div>
              {isSomeoneElse ? (
                <>
                  <div className="ba-summary-item">
                    <span>Patient / Recipient Name</span>
                    <strong>{recipient.name || "—"}</strong>
                  </div>
                  <div className="ba-summary-item">
                    <span>Age</span>
                    <strong>{recipient.age ? `${recipient.age} years` : "—"}</strong>
                  </div>
                  <div className="ba-summary-item">
                    <span>Gender</span>
                    <strong>
                      {recipient.gender ? capitalize(recipient.gender) : "—"}
                    </strong>
                  </div>
                  <div className="ba-summary-item">
                    <span>Mobile Number</span>
                    <strong>{recipient.phone || "—"}</strong>
                  </div>
                  <div className="ba-summary-item">
                    <span>Email Address</span>
                    <strong>{recipient.email || "Not provided"}</strong>
                  </div>
                  <div className="ba-summary-item">
                    <span>Relationship</span>
                    <strong>{recipient.relationship || "—"}</strong>
                  </div>
                </>
              ) : (
                <p className="ba-summary-note">
                  Your profile information will be used for this appointment.
                </p>
              )}
            </div>

            <div className="ba-summary-section">
              <h4>Health Concern</h4>
              <div className="ba-summary-item ba-summary-item-wrap">
                <span>Main Reason for Consultation</span>
                <strong>
                  {formData.reasons.length
                    ? formData.reasons.join(", ")
                    : "—"}
                </strong>
              </div>
              {formData.reasons.includes("Other") && formData.symptoms.trim() && (
                <div className="ba-summary-item ba-summary-item-wrap">
                  <span>Additional Symptoms</span>
                  <strong>{formData.symptoms.trim()}</strong>
                </div>
              )}
            </div>

            <div className="ba-summary-section">
              <h4>Consultation Type</h4>
              <div className="ba-summary-item">
                <span>Consultation Type</span>
                <strong className="ba-summary-type">
                  {formData.consultationType === "video" && (
                    <Video size={16} aria-hidden="true" />
                  )}
                  {consultationLabel}
                </strong>
              </div>
              {formData.consultationType === "video" && (
                <div className="ba-video-note ba-video-note-compact" role="status">
                  <Video size={16} />
                  <span>
                    Video consultation appointment. Secure joining details will be
                    shared once available; no video link is generated during
                    booking.
                  </span>
                </div>
              )}
            </div>

            <div className="ba-summary-section">
              <h4>Doctor & Appointment</h4>
              <div className="ba-summary-item">
                <span>Doctor</span>
                <strong>
                  {formData.doctor?.name || "—"}
                  {formData.doctor?.specialization
                    ? ` • ${formData.doctor.specialization}`
                    : ""}
                </strong>
              </div>
              <div className="ba-summary-item">
                <span>Service</span>
                <strong>{serviceName}</strong>
              </div>
              <div className="ba-summary-item">
                <span>Appointment Date</span>
                <strong>
                  {formData.appointmentDate
                    ? formatDisplayDate(formData.appointmentDate)
                    : "—"}
                </strong>
              </div>
              <div className="ba-summary-item">
                <span>Appointment Time</span>
                <strong>{formData.appointmentTime || "—"}</strong>
              </div>
            </div>

            <div className="ba-summary-section ba-pricing">
              <h4>Payment Summary</h4>
              <div className="ba-summary-item">
                <span>Consultation Fee</span>
                <strong>₹{consultationFee}</strong>
              </div>
              <div className="ba-summary-item ba-total">
                <span>Total Amount</span>
                <strong>₹{consultationFee}</strong>
              </div>
<<<<<<< HEAD
              <div className="ba-payment-method" aria-label="Payment method">
                <span className="ba-payment-method-mark" aria-hidden="true">R</span>
                <span><strong>Razorpay</strong><small>Online payment</small></span>
                <span className="ba-payment-selected">Selected</span>
              </div>
            </div>

            {paymentConfirmed && (
              <div className="ba-confirmation-box" role="status">
                <CheckCircle size={18} />
                <span>You confirmed you want to proceed. Book the appointment to send your request to the doctor.</span>
              </div>
            )}

=======
            </div>

>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
            <div className="ba-confirmation-box">
              <CheckCircle size={18} />
              <span>
                By confirming, your appointment request will be sent to the
                selected doctor for approval. You can track its status in My
                Appointments.
              </span>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  if (createdAppointment) {
    const createdTypeLabel = getConsultationLabel(
      createdAppointment.consultationType || formData.consultationType
    );
    const recipientName =
      createdAppointment.patientDetails?.name || formData.basicInfo.name;

    return (
      <div className="ba-container">
        <div className="ba-success">
          <div className="ba-success-card">
            <div className="ba-success-icon">
              <CheckCircle size={56} />
            </div>
            <h1>Appointment Request Submitted!</h1>
            <p>
              Your appointment request has been sent to the doctor for
              confirmation. You can track the status in My Appointments.
            </p>
            <div className="ba-success-details">
              <p>
                <strong>Appointment ID:</strong>{" "}
                {createdAppointment.appointmentId}
              </p>
              <p>
                <strong>Doctor:</strong>{" "}
                {formData.doctor?.name || "Selected Doctor"}
              </p>
              <p>
                <strong>Patient:</strong> {recipientName}
                {formData.bookingFor === "someone-else"
                  ? " (Someone Else)"
                  : " (Myself)"}
              </p>
              <p>
                <strong>Date:</strong>{" "}
                {formatDisplayDate(
                  createdAppointment.appointmentDate ||
                    formData.appointmentDate
                )}
              </p>
              <p>
                <strong>Time:</strong>{" "}
                {createdAppointment.appointmentTime || formData.appointmentTime}
              </p>
              <p>
                <strong>Consultation Type:</strong> {createdTypeLabel}
              </p>
              <p>
                <strong>Reason:</strong>{" "}
                {createdAppointment.reasons?.length
                  ? createdAppointment.reasons.join(", ")
                  : createdAppointment.reason || formData.reasons.join(", ")}
              </p>
            </div>
            <div className="ba-success-actions">
              <button
                type="button"
                className="ba-btn-primary"
                onClick={() => navigate("/appointments")}
              >
                View My Appointments
              </button>
              <button
                type="button"
                className="ba-btn-secondary"
                onClick={() => navigate("/")}
              >
                Go to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = (phase / STEPS.length) * 100;

  return (
    <div className="ba-container">
      <div className="ba-progress">
        <div className="ba-stepper" aria-label="Booking progress">
          {STEPS.map((step) => (
            <div
              key={step.id}
              className={`ba-step ${phase === step.id ? "active" : ""} ${
                phase > step.id ? "completed" : ""
              }`}
              aria-current={phase === step.id ? "step" : undefined}
            >
              <span className="ba-step-number">
                {phase > step.id ? <Check size={12} /> : step.id}
              </span>
              <span className="ba-step-label">{step.label}</span>
            </div>
          ))}
        </div>
        <div className="ba-progress-bar">
          <div
            className="ba-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="ba-progress-text">
          Step {phase} of {STEPS.length} • {STEPS[phase - 1].label}
        </div>
      </div>

      <div className="ba-content">
<<<<<<< HEAD
        {submitError && phase !== 7 && (
=======
        {submitError && phase !== 8 && (
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
          <div className="ba-error" role="alert">
            <AlertCircle size={18} />
            <span>{submitError}</span>
          </div>
        )}

        {renderCurrentPhase()}

        <div className="ba-actions">
          <button
            type="button"
            className="ba-btn-prev"
            onClick={handlePreviousStep}
            disabled={phase === 1 || submitting}
          >
            <ChevronLeft size={18} />
            Previous
          </button>

<<<<<<< HEAD
          {phase < 7 ? (
=======
          {phase < 8 ? (
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
            <button
              type="button"
              className="ba-btn-next"
              onClick={handleNextStep}
            >
              Next
              <ChevronRight size={18} />
            </button>
<<<<<<< HEAD
          ) : paymentConfirmed ? (
              <button
                type="button"
                className="ba-btn-next"
                onClick={handleConfirmBooking}
                disabled={submitting}
              >
                {submitting ? <><Loader size={16} className="spinner" /> Processing...</> : <><CheckCircle size={18} /> Book Appointment</>}
              </button>
            ) : (
              <button type="button" className="ba-btn-next" onClick={handleProceedToPayment}>
                Proceed to Pay
                <ChevronRight size={18} />
              </button>
            )}
=======
          ) : (
            <button
              type="button"
              className="ba-btn-next"
              onClick={handleConfirmBooking}
              disabled={submitting}
            >
              {submitting ? (
                <>
                  <Loader size={16} className="spinner" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle size={18} />
                  Confirm Booking
                </>
              )}
            </button>
          )}
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        </div>
      </div>
    </div>
  );
}
