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
  ShieldCheck,
  User,
  Users,
  Video,
} from "lucide-react";
import DatePicker, {
  formatDisplayDate,
  getTodayString,
  parseDateString,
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

const GENERAL_CARE_SPECIALTIES = [
  "general physician",
  "general practitioner",
  "family medicine",
  "primary care",
  "internal medicine",
];

const SPECIALTIES_BY_REASON = {
  Fever: ["infectious disease", ...GENERAL_CARE_SPECIALTIES],
  Infection: ["infectious disease", ...GENERAL_CARE_SPECIALTIES],
  Headache: ["neurolog"],
  "Body Pain": ["orthop", "rheumat", "pain medicine", "physiatry", "physical medicine", ...GENERAL_CARE_SPECIALTIES],
  "Cough and Cold": ["pulmon", "respiratory", "infectious disease", ...GENERAL_CARE_SPECIALTIES],
  "Stomach Problems": ["gastroenter", "digestive", ...GENERAL_CARE_SPECIALTIES],
  "Skin Problems": ["dermatolog", "skin"],
  "General Health Checkup": [],
};

const getRelevantDoctors = (doctors, reasons, symptoms = "") => {
  if (reasons.length === 1 && reasons[0] === "Follow-up Consultation") return doctors;

  // Follow-up is commonly selected alongside a concern; it must not make the
  // specialty-specific selection fall back to general care.
  const relevantReasons = reasons.filter((reason) => reason !== "Follow-up Consultation");

  const otherText = relevantReasons.includes("Other") ? String(symptoms).toLowerCase() : "";
  const specialtyReasons = relevantReasons.filter((reason) =>
    Object.hasOwn(SPECIALTIES_BY_REASON, reason) &&
    (SPECIALTIES_BY_REASON[reason] || []).length > 0
  );
  const explicitSpecialtyKeywords = specialtyReasons.flatMap(
    (reason) => SPECIALTIES_BY_REASON[reason] || []
  );
  const specialtyKeywords = [...explicitSpecialtyKeywords];

  if (relevantReasons.includes("Other")) {
    if (/heart|chest|palpitation|cardiac/.test(otherText)) specialtyKeywords.push("cardiolog");
    if (/skin|rash|acne|itch/.test(otherText)) specialtyKeywords.push("dermatolog", "skin");
    if (/joint|bone|muscle|back pain|body pain/.test(otherText)) specialtyKeywords.push("orthop", "rheumat", "pain medicine");
    if (/stomach|abdominal|digestive|bowel/.test(otherText)) specialtyKeywords.push("gastroenter", "digestive");
    if (/headache|migraine|seizure|nerve/.test(otherText)) specialtyKeywords.push("neurolog");
  }

  if (relevantReasons.includes("Follow-up Consultation") && specialtyKeywords.length === 0) {
    return doctors;
  }

  // General physicians are a fallback only for general or unclassified concerns.
  if (specialtyKeywords.length === 0) specialtyKeywords.push(...GENERAL_CARE_SPECIALTIES);

  const matchedDoctors = doctors.filter((doctor) => {
    const specialization = String(doctor.specialization || "").toLowerCase();
    return specialtyKeywords.some((keyword) => specialization.includes(keyword));
  });

  return matchedDoctors;
};

const CONSULTATION_OPTIONS = [
  {
    value: "video",
    title: "Video Call Consultation",
    badge: "Video Call",
    icon: Video,
    image: "https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=400&q=80",
    imageAlt: "Doctor on a video call consultation",
    description: "Consult with your doctor from the comfort of home through a secure video consultation.",
  },
  {
    value: "phone",
    title: "Phone Call Consultation",
    badge: "Phone Call",
    icon: Phone,
    image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=400&q=80",
    imageAlt: "Doctor available for a phone consultation",
    description: "Speak with your doctor directly over a phone call from wherever you are.",
  },
  {
    value: "home-visit",
    title: "Home Visit Consultation",
    badge: "Home Visit",
    icon: Home,
    image: "https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=400&q=80",
    imageAlt: "Doctor visiting a patient at home",
    description: "Have the doctor visit you at home for a convenient in-person consultation.",
  },
  {
    value: "clinic",
    title: "Clinic Consultation",
    badge: "Clinic Visit",
    icon: MapPin,
    image: "https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=400&q=80",
    imageAlt: "Modern clinic reception for in-person visit",
    description: "Visit the doctor at the clinic for a face-to-face consultation.",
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
  { id: 2, label: "Appointment For" },
  { id: 3, label: "Health Concern" },
  { id: 4, label: "Consultation Type" },
  { id: 5, label: "Doctor, Date & Time" },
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

const DEMO_SPECIALISTS = {
  "Skin Problems": { _id: "demo-doctor-skin", name: "Dr. Maya Sharma", specialization: "Dermatologist" },
  "Stomach Problems": { _id: "demo-doctor-digestive", name: "Dr. Maya Sharma", specialization: "Gastroenterologist" },
  "Headache": { _id: "demo-doctor-neuro", name: "Dr. Maya Sharma", specialization: "Neurologist" },
  "Cough and Cold": { _id: "demo-doctor-respiratory", name: "Dr. Maya Sharma", specialization: "Pulmonologist" },
  Infection: { _id: "demo-doctor-infectious", name: "Dr. Maya Sharma", specialization: "Infectious Disease Specialist" },
  Fever: { _id: "demo-doctor-infectious", name: "Dr. Maya Sharma", specialization: "Infectious Disease Specialist" },
  "Body Pain": { _id: "demo-doctor-orthopedic", name: "Dr. Maya Sharma", specialization: "Orthopedic Specialist" },
};

const getDemoDoctorsForReasons = (reasons, symptoms) => {
  const specialists = reasons
    .map((reason) => DEMO_SPECIALISTS[reason])
    .filter(Boolean);
  if (reasons.includes("Other")) {
    const text = String(symptoms || "").toLowerCase();
    const matchingReason = Object.entries({
      skin: "Skin Problems", rash: "Skin Problems", acne: "Skin Problems", itch: "Skin Problems",
      stomach: "Stomach Problems", digestive: "Stomach Problems", headache: "Headache", migraine: "Headache",
      cough: "Cough and Cold", breathing: "Cough and Cold", fever: "Fever", infection: "Infection",
      bone: "Body Pain", joint: "Body Pain", muscle: "Body Pain",
    }).find(([keyword]) => text.includes(keyword));
    if (matchingReason) specialists.push(DEMO_SPECIALISTS[matchingReason[1]]);
  }
  const demos = specialists.length ? specialists : [DEMO_DOCTOR];
  return demos.map((doctor) => ({
    ...DEMO_DOCTOR,
    ...doctor,
    qualifications: doctor.qualifications || DEMO_DOCTOR.qualifications,
    experience: doctor.experience || DEMO_DOCTOR.experience,
    hospitalName: doctor.hospitalName || DEMO_DOCTOR.hospitalName,
    consultationFee: doctor.consultationFee || DEMO_DOCTOR.consultationFee,
    rating: doctor.rating || DEMO_DOCTOR.rating,
    isDemo: true,
  }));
};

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

const PHASE_FOR_ERROR = {
  terms: 1,
  basicName: 2,
  basicAge: 2,
  basicGender: 2,
  basicPhone: 2,
  basicEmail: 2,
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
  const [paymentMethod, setPaymentMethod] = useState("razorpay");
  const [razorpayConfigured, setRazorpayConfigured] = useState(true);
  const [pendingPaymentAppointment, setPendingPaymentAppointment] = useState(null);
  const [paymentStatus, setPaymentStatus] = useState("idle");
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

        const profileComplete = Boolean(
          patient?.name?.trim() &&
          Number.isInteger(Number(patient?.age)) &&
          Number(patient.age) >= 1 && Number(patient.age) <= 120 &&
          normalizeGender(patient?.gender) &&
          patient?.phone?.trim() &&
          patient?.email?.trim()
        );

        if (active && patient && !profileComplete && !location.state?.profileCompleted) {
          navigate("/profile", {
            replace: true,
            state: {
              returnTo: "/book-appointment",
              profileRequiredFor: "booking",
              missingProfileFields: [
                !patient.name?.trim() && "name",
                !(Number.isInteger(Number(patient.age)) && Number(patient.age) >= 1 && Number(patient.age) <= 120) && "age",
                !normalizeGender(patient.gender) && "gender",
                !patient.phone?.trim() && "phone",
                !patient.email?.trim() && "email",
              ].filter(Boolean),
            },
          });
          return;
        }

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
  }, [location.state?.profileCompleted, navigate]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [phase]);

  // Fetch doctors when the doctor selection step is active
  useEffect(() => {
    if (phase !== 5 || !formData.consultationType) return;

    let active = true;

    const fetchDoctors = async () => {
      setDoctorsLoading(true);
      setDoctorsError("");
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`${API_BASE}/api/appointments/doctors`, {
          params: {
            consultationType: formData.consultationType,
            availability: "all",
          },
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (!active) return;

        if (response.data.success) {
          const availableDoctors = response.data.doctors || [];
          setDoctors(getRelevantDoctors(availableDoctors, formData.reasons, formData.symptoms));
        } else {
          setDoctors(getDemoDoctorsForReasons(formData.reasons, formData.symptoms));
        }
      } catch (error) {
        console.error("Error fetching doctors:", error);
        if (active) {
          setDoctors(getDemoDoctorsForReasons(formData.reasons, formData.symptoms));
        }
      } finally {
        if (active) setDoctorsLoading(false);
      }
    };

    fetchDoctors();
    return () => {
      active = false;
    };
  }, [phase, formData.consultationType, formData.reasons, formData.symptoms, doctorsRefreshKey]);

  // Fetch time slots for the selected doctor and date
  useEffect(() => {
    if (
      phase !== 5 ||
      !formData.doctorId ||
      !formData.appointmentDate ||
      !formData.consultationType
    ) {
      return;
    }

    let active = true;

    if (formData.doctor?.isDemo) {
      const duration = Number(formData.doctor.consultationDuration) || 30;
      const toMinutes = (time) => {
        const [hours, minutes] = String(time || "").split(":").map(Number);
        return hours * 60 + minutes;
      };
      const demoSlots = [];
      [
        [formData.doctor.morningSessionEnabled !== false, formData.doctor.morningStart || "09:00", formData.doctor.morningEnd || "12:00"],
        [formData.doctor.eveningSessionEnabled !== false, formData.doctor.eveningStart || "16:00", formData.doctor.eveningEnd || "20:00"],
      ].forEach(([enabled, start, end]) => {
        if (!enabled) return;
        for (let minute = toMinutes(start); minute + duration <= toMinutes(end); minute += duration) {
          const format = (value) => `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
          demoSlots.push({ startTime: format(minute), endTime: format(minute + duration), isBooked: false });
        }
      });
      setSlots(demoSlots);
      setSlotsError("");
      setSlotsLoading(false);
      return () => {
        active = false;
      };
    }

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
    formData.doctor,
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
        return formData.bookingFor === "myself"
          ? {}
          : validateRecipient();
      case 3:
        return validateReasonStep();
      case 4:
        return VALID_CONSULTATION_TYPES.includes(formData.consultationType)
          ? {}
          : { consultationType: "Please select a consultation type" };
      case 5: {
        const nextErrors = {};
        if (!formData.doctorId) nextErrors.doctorId = "Please select a doctor";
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
    for (let step = 1; step <= 5; step += 1) {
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
    setPhase((prev) => (prev === 5 ? 7 : Math.min(5, prev + 1)));
  };

  const handlePreviousStep = () => {
    setErrors({});
    setSubmitError("");
    setPhase((prev) => (prev === 7 ? 5 : Math.max(1, prev - 1)));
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
      doctorId: "",
      doctor: null,
      appointmentDate: "",
      appointmentTime: "",
    }));
    setDoctors([]);
    setSlots([]);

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

  const startRazorpayCheckout = async (appointment) => {
    setPaymentStatus("starting");
    const token = localStorage.getItem("token");
    let orderResponse;
    try {
      orderResponse = await axios.post(
        `${API_BASE}/api/appointments/payment/order`,
        { appointmentId: appointment._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    } catch (error) {
      const message = error.response?.data?.message || "Unable to create payment order";
      if (/razorpay is not configured/i.test(message)) setRazorpayConfigured(false);
      throw new Error(/razorpay is not configured/i.test(message)
        ? "Online payment is not enabled yet. Choose Pay at clinic, or ask the administrator to add Razorpay test keys to BackEnd/.env."
        : message);
    }
    const { keyId, order } = orderResponse.data;

    if (!window.Razorpay) {
      await new Promise((resolve, reject) => {
        const existingScript = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
        if (existingScript) {
          existingScript.addEventListener("load", resolve, { once: true });
          existingScript.addEventListener("error", () => reject(new Error("Unable to load Razorpay checkout")), { once: true });
          return;
        }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        script.onload = resolve;
        script.onerror = () => reject(new Error("Unable to load Razorpay checkout"));
        document.body.appendChild(script);
      });
    }

    const checkout = new window.Razorpay({
      key: keyId,
      amount: order.amount,
      currency: order.currency,
      name: "MediMind AI",
      description: `Appointment with ${formData.doctor?.name || "your doctor"}`,
      image: `${window.location.origin}/favicon.ico`,
      order_id: order.id,
      prefill: {
        name: formData.basicInfo.name,
        email: formData.basicInfo.email,
        contact: formData.basicInfo.phone,
      },
      theme: { color: "#159d81" },
      retry: { enabled: true, max_count: 2 },
      modal: { confirm_close: true },
      handler: async (paymentResponse) => {
        setPaymentStatus("verifying");
        setSubmitError("");
        try {
          const verified = await axios.post(
            `${API_BASE}/api/appointments/payment/verify`,
            { appointmentId: appointment._id, ...paymentResponse },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          setPendingPaymentAppointment(null);
          setPaymentStatus("paid");
          setCreatedAppointment(verified.data.appointment || appointment);
          window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (error) {
          setPaymentStatus("verification_failed");
          setSubmitError(error.response?.data?.message || "Payment verification failed. Please contact support before retrying.");
        }
      },
      modal: {
        ondismiss: () => {
          setPaymentStatus("cancelled");
          setSubmitError("Payment was not completed. Your appointment is saved and you can retry payment or choose pay at clinic.");
        },
      },
    });
    checkout.on("payment.failed", (response) => {
      setPaymentStatus("failed");
      setSubmitError(response.error?.description || "Payment failed. Please try another method or retry.");
    });
    checkout.open();
  };

  const handleConfirmBooking = async () => {
    if (pendingPaymentAppointment) {
      setSubmitting(true);
      setSubmitError("");
      try {
        if (paymentMethod === "razorpay") {
          await startRazorpayCheckout(pendingPaymentAppointment);
        } else {
          const response = await axios.post(
            `${API_BASE}/api/appointments/payment/clinic`,
            { appointmentId: pendingPaymentAppointment._id },
            { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
          );
          setCreatedAppointment(response.data.appointment || pendingPaymentAppointment);
          setPendingPaymentAppointment(null);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      } catch (error) {
        setPaymentStatus("failed");
        setSubmitError(error.response?.data?.message || error.message || "Unable to start Razorpay checkout");
      } finally {
        setSubmitting(false);
      }
      return;
    }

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
    setPaymentStatus(paymentMethod === "razorpay" ? "starting" : "idle");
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
      payload.append("paymentMethod", paymentMethod);

      if (paymentMethod === "razorpay" && !razorpayConfigured) {
        setSubmitError("Online payment is not enabled yet. Choose Pay at clinic, or ask the administrator to add Razorpay test keys to BackEnd/.env.");
        setPaymentStatus("failed");
        return;
      }

      const response = await axios.post(`${API_BASE}/api/appointments`, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.data.success) {
        if (paymentMethod === "razorpay") {
          setPendingPaymentAppointment(response.data.appointment);
          await startRazorpayCheckout(response.data.appointment);
        } else {
          setCreatedAppointment(response.data.appointment);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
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

  const renderCurrentPhase = () => {
    switch (phase) {
      case 1:
        return (
          <div className="ba-phase" key={phase}>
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
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 2 • Appointment For"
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

            {formData.bookingFor === "someone-else" && (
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

      case 3:
        return (
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 3 • Health Concern"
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

      case 4:
        return (
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 4 • Consultation Type"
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
                    className={`ba-consultation-card ${selected ? "selected" : ""}`}
                  >
                    <input
                      id={inputId}
                      type="checkbox"
                      name="consultation-type"
                      value={option.value}
                      checked={selected}
                      onChange={() => handleConsultationTypeChange(option.value)}
                      className="ba-consult-card-input"
                      aria-invalid={Boolean(errors.consultationType)}
                    />
                    <div className="ba-consult-card-img-wrap">
                      <img
                        src={option.image}
                        alt={option.imageAlt}
                        className="ba-consult-card-img"
                        loading="lazy"
                      />
                      <span className="ba-consult-card-img-icon" aria-hidden="true">
                        <OptionIcon size={18} />
                      </span>
                    </div>
                    <span className="ba-badge">{option.badge}</span>
                    <h3>{option.title}</h3>
                    <p>{option.description}</p>
                    <span className="ba-option-check ba-consult-check" aria-hidden="true">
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

      case 5:
        return (
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 5 • Select Doctor"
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
                  {formData.reasons.some((reason) => SPECIALTIES_BY_REASON[reason]?.length)
                    ? `No doctor for your selected specialty currently offers ${getConsultationLabel(formData.consultationType)}. Go back to Step 4 and choose Video Call, Phone Call, or Clinic Consultation to see the available matching specialists.`
                    : `No doctors are currently available for ${getConsultationLabel(formData.consultationType)}. Go back to Step 4 and choose another consultation type.`}
                </p>
                <button
                  type="button"
                  className="ba-retry-btn"
                  onClick={() => {
                    setFormData((prev) => ({
                      ...prev,
                      doctorId: "",
                      doctor: null,
                      appointmentDate: "",
                      appointmentTime: "",
                    }));
                    setPhase(4);
                  }}
                >
                  Change consultation type
                </button>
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
                        {doctor.isDemo && <span className="ba-demo-badge">Demo profile · sample listing</span>}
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

            <PhaseHeading
              kicker="Appointment time"
              title="Select date and time"
              description={`Choose a convenient date and time with ${formData.doctor?.name || "your selected doctor"}.`}
            />
            <div className={`ba-field ba-date-field ${errors.appointmentDate ? "has-error" : ""}`}>
              <label htmlFor="ba-appointment-date">Appointment Date <span className="ba-required">*</span></label>
              <DatePicker
                id="ba-appointment-date"
                value={formData.appointmentDate}
                onChange={handleDateChange}
                min={getTodayString()}
                placeholder="DD/MM/YYYY"
                ariaLabel="Appointment date"
                ariaInvalid={Boolean(errors.appointmentDate)}
                ariaDescribedBy={errors.appointmentDate ? "ba-appointment-date-error" : undefined}
              />
              <FieldError id="ba-appointment-date-error" message={errors.appointmentDate} />
            </div>
            {!formData.doctorId ? (
              <div className="ba-info-box"><p>Select a doctor to view available appointment times.</p></div>
            ) : !formData.appointmentDate ? (
              <div className="ba-info-box"><p>Select a date to view available time slots.</p></div>
            ) : slotsLoading ? (
              <div className="ba-loading" role="status"><Loader size={24} className="spinner" /><p>Loading available time slots...</p></div>
            ) : slotsError ? (
              <div className="ba-error" role="alert"><AlertCircle size={18} /><span>{slotsError}</span></div>
            ) : slots.length === 0 ? (
              <div id="ba-slots-list" tabIndex={-1} className="ba-info-box"><p>No time slots are available for this date. Please choose another date.</p></div>
            ) : (
              <div className={`ba-field ${errors.appointmentTime ? "has-error" : ""}`}>
                <label id="ba-time-slots-label">Available Time Slots <span className="ba-required">*</span></label>
                <div id="ba-slots-list" tabIndex={-1} className="ba-slots-grid" role="group" aria-labelledby="ba-time-slots-label" aria-invalid={Boolean(errors.appointmentTime)} aria-describedby={errors.appointmentTime ? "ba-appointment-time-error" : undefined}>
                  {slots.map((slot, index) => {
                    const selected = formData.appointmentTime === slot.startTime;
                    const slotLabel = slot.endTime ? `${slot.startTime} - ${slot.endTime}` : slot.startTime;
                    return <button key={`${slot.startTime}-${index}`} type="button" className={`ba-slot-btn ${selected ? "selected" : ""}`} disabled={slot.isBooked} onClick={() => handleTimeSelect(slot.startTime)} aria-pressed={selected}>{slotLabel}</button>;
                  })}
                </div>
                <FieldError id="ba-appointment-time-error" message={errors.appointmentTime} />
              </div>
            )}
          </div>
        );

      case 6:
        return (
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 6 • Date & Time"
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

      case 7: {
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
          <div className="ba-phase" key={phase}>
            <PhaseHeading
              kicker="Step 6 • Review & Confirm"
              title="Review your appointment"
              description="Please check all details before confirming your booking."
            />

            {submitError && (
              <div className="ba-error" role="alert">
                <AlertCircle size={18} />
                <span>{submitError}</span>
              </div>
            )}
            {paymentStatus === "verifying" && (
              <div className="ba-payment-progress" role="status" aria-live="polite">
                <Loader size={18} className="spinner" />
                <span>Payment received. Verifying it securely… Please keep this page open.</span>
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
                <span>{paymentMethod === "razorpay" ? "Pay securely now" : "Total amount due"}</span>
                <strong>₹{Number(consultationFee).toLocaleString("en-IN")}</strong>
              </div>
              <fieldset className="ba-payment-options">
                <legend>Choose payment method</legend>
                <label className={`ba-payment-method ${paymentMethod === "razorpay" ? "is-selected" : ""}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="razorpay"
                    checked={paymentMethod === "razorpay"}
                    onChange={() => setPaymentMethod("razorpay")}
                  />
                  <span className="ba-payment-method-mark" aria-hidden="true">R</span>
                  <span><strong>Pay online with Razorpay</strong><small>{razorpayConfigured ? "UPI, cards, net banking and wallets" : "Unavailable until Razorpay test keys are configured"}</small></span>
                  <span className={`ba-payment-selected ${paymentMethod === "razorpay" ? "is-visible" : ""}`}>
                    {paymentMethod === "razorpay" ? "Selected" : ""}
                  </span>
                </label>
                <label className={`ba-payment-method ${paymentMethod === "pay_at_clinic" ? "is-selected" : ""}`}>
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="pay_at_clinic"
                    checked={paymentMethod === "pay_at_clinic"}
                    onChange={() => setPaymentMethod("pay_at_clinic")}
                  />
                  <span className="ba-payment-method-mark" aria-hidden="true">₹</span>
                  <span><strong>Pay at clinic</strong><small>Pay the doctor during your visit</small></span>
                  <span className={`ba-payment-selected ${paymentMethod === "pay_at_clinic" ? "is-visible" : ""}`}>
                    {paymentMethod === "pay_at_clinic" ? "Selected" : ""}
                  </span>
                </label>
              </fieldset>
              <div className="ba-payment-security" role="note">
                <span className="ba-payment-security-icon"><ShieldCheck size={17} /></span>
                <span><strong>Secure payment</strong><small>Your payment details are handled securely by Razorpay. MediMind AI never stores your card or UPI credentials.</small></span>
              </div>
            </div>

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

  const displayStep = phase === 7 ? STEPS.length : phase;
  const progressPercent = (displayStep / STEPS.length) * 100;
  const consultationFee = formData.doctor?.consultationFee ?? 500;

  return (
    <div className="ba-container">

      {/* ── Hero Banner ── */}
      <div className="ba-hero-banner">
        <img
          className="ba-hero-banner-img"
          src="https://images.unsplash.com/photo-1631217868264-e5b90bb7e133?auto=format&fit=crop&w=1400&q=80"
          alt="Doctor ready for a patient consultation"
          loading="eager"
        />
        <div className="ba-hero-banner-overlay" />
        <div className="ba-hero-banner-content">
          <div className="ba-hero-icon"><Calendar size={26} /></div>
          <div>
            <p className="ba-hero-eyebrow">MEDIMIND AI</p>
            <h1 className="ba-hero-title">Book an Appointment</h1>
            <p className="ba-hero-subtitle">Connect with the right doctor in a few simple steps.</p>
          </div>
        </div>
        <div className="ba-hero-trust-strip">
          <div className="ba-hero-trust-item">
            <img src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=120&h=120&q=80" alt="Verified doctors" />
            <span>Verified doctors</span>
          </div>
          <div className="ba-hero-trust-divider" />
          <div className="ba-hero-trust-item">
            <img src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=120&h=120&q=80" alt="Video, phone & clinic options" />
            <span>Video, phone & clinic</span>
          </div>
          <div className="ba-hero-trust-divider" />
          <div className="ba-hero-trust-item">
            <img src="https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=120&h=120&q=80" alt="Home visit available" />
            <span>Home visits available</span>
          </div>
          <div className="ba-hero-trust-divider" />
          <div className="ba-hero-trust-item">
            <img src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=120&h=120&q=80" alt="Instant confirmation" />
            <span>Instant confirmation</span>
          </div>
        </div>
      </div>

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
          Step {displayStep} of {STEPS.length} • {STEPS[displayStep - 1].label}
        </div>
      </div>

      <div className="ba-content">
        {submitError && phase !== 7 && (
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

          {phase < 7 ? (
            <button
              type="button"
              className="ba-btn-next"
              onClick={handleNextStep}
            >
              Next
              <ChevronRight size={18} />
            </button>
          ) : (
            <button
              type="button"
              className="ba-btn-next"
              onClick={handleConfirmBooking}
              disabled={submitting || paymentStatus === "verifying"}
            >
              {submitting ? (
                <><Loader size={16} className="spinner" /> Processing...</>
              ) : pendingPaymentAppointment ? (
                <>Retry Razorpay Payment <ChevronRight size={18} /></>
              ) : paymentMethod === "razorpay" ? (
                <>Pay ₹{consultationFee} with Razorpay <ChevronRight size={18} /></>
              ) : (
                <>Book and Pay at Clinic <CheckCircle size={18} /></>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
