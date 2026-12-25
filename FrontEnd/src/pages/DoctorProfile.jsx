import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import DatePicker, { getTodayString } from "../components/DatePicker";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  CalendarDays,
  Clock,
  Sun,
  Moon,
  Timer,
  Edit3,
  X,
  Camera,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Stethoscope,
  GraduationCap,
  Building2,
  IndianRupee,
  Languages,
  FileText,
  Briefcase,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Plus,
  Copy,
  Trash2
} from "lucide-react";
import "../styles/doctor-profile.css";

const API_BASE = "http://localhost:5000";
const PROFILE_API = `${API_BASE}/api/profile/doctor`;

const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

const GENDER_OPTIONS = ["Male", "Female", "Other", "Prefer not to say"];
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isValidDateOfBirth = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return false;
  }
  return value <= getTodayString();
};

const resolvePhotoUrl = (value) => {
  if (!value) return "";
  if (/^https?:\/\//i.test(value) || value.startsWith("data:") || value.startsWith("blob:")) {
    return value;
  }
  return `${API_BASE}${value.startsWith("/") ? "" : "/"}${value}`;
};

const getInitials = (name) => {
  const parts = String(name || "")
    .replace(/^(dr\.?|prof\.?)\s+/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const formatTime = (value) => {
  if (!value || !TIME_REGEX.test(value)) return "Not set";
  const [hours, minutes] = value.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const displayHour = hours % 12 || 12;
  return `${displayHour}:${String(minutes).padStart(2, "0")} ${suffix}`;
};

const formatExperience = (value) => {
  if (value === null || value === undefined || value === "") return "Not added";
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "Not added";
  return `${numeric} ${numeric === 1 ? "Year" : "Years"}`;
};

const formatFee = (value) => {
  if (value === null || value === undefined || value === "") return "Not added";
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "Not added";
  return `₹${numeric.toLocaleString("en-IN")}`;
};

const splitCommaList = (value) => {
  const seen = new Set();
  const result = [];
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .forEach((item) => {
      const key = item.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push(item);
    });
  return result;
};

const buildFormFromProfile = (profile) => ({
  name: profile.name || "",
  email: profile.email || "",
  phone: profile.phone || "",
  gender: profile.gender || "",
  dateOfBirth: profile.dateOfBirth || "",
  address: profile.address || "",
  registrationNumber: profile.registrationNumber || "",
  qualifications: Array.isArray(profile.qualifications) ? profile.qualifications.join(", ") : "",
  specialization: profile.specialization || "",
  experience: profile.experience ?? "",
  hospitalName: profile.hospitalName || "",
  consultationFee: profile.consultationFee ?? "",
  languages: Array.isArray(profile.languages) ? profile.languages.join(", ") : "",
  bio: profile.bio || "",
  isAvailable: profile.isAvailable !== false,
  workingDays:
    Array.isArray(profile.workingDays) && profile.workingDays.length > 0
      ? WEEK_DAYS.filter((day) => profile.workingDays.includes(day))
      : WEEK_DAYS.slice(0, 5),
  availableFrom: profile.availableFrom || "09:00",
  availableTo: profile.availableTo || "17:00",
  morningSessionEnabled: profile.morningSessionEnabled !== false,
  morningStart: profile.morningStart || "09:00",
  morningEnd: profile.morningEnd || "12:00",
  eveningSessionEnabled: profile.eveningSessionEnabled !== false,
  eveningStart: profile.eveningStart || "16:00",
  eveningEnd: profile.eveningEnd || "20:00",
  consultationDuration: profile.consultationDuration ?? 30
});

const validateForm = (values, photoFile) => {
  const errors = {};
  const name = values.name.trim();
  if (name.length < 2 || name.length > 120) {
    errors.name = "Full name must be between 2 and 120 characters.";
  }

  const email = values.email.trim();
  if (!EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  const phone = values.phone.trim();
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (
      phone.length > 30 ||
      !/^[+\d][\d\s\-()]{5,24}$/.test(phone) ||
      digits.length < 7 ||
      digits.length > 15
    ) {
      errors.phone = "Enter a valid mobile number (7 to 15 digits).";
    }
  }

  if (values.gender && !GENDER_OPTIONS.includes(values.gender)) {
    errors.gender = "Select a valid gender option.";
  }

  if (values.dateOfBirth && !isValidDateOfBirth(values.dateOfBirth)) {
    errors.dateOfBirth = "Enter a valid date of birth that is not in the future.";
  }

  if (values.address.trim().length > 500) {
    errors.address = "Address must be 500 characters or fewer.";
  }

  if (values.registrationNumber.trim().length > 60) {
    errors.registrationNumber = "Registration number must be 60 characters or fewer.";
  }

  const specialization = values.specialization.trim();
  if (!specialization) {
    errors.specialization = "Medical specialization is required.";
  } else if (specialization.length > 120) {
    errors.specialization = "Specialization must be 120 characters or fewer.";
  }

  const qualifications = splitCommaList(values.qualifications);
  if (qualifications.length === 0) {
    errors.qualifications = "Add at least one medical degree or qualification.";
  } else if (qualifications.length > 20) {
    errors.qualifications = "Add no more than 20 qualifications.";
  } else if (qualifications.some((item) => item.length > 120)) {
    errors.qualifications = "Each qualification must be 120 characters or fewer.";
  }

  const experienceRaw = String(values.experience ?? "").trim();
  const experience = Number(experienceRaw);
  if (!experienceRaw || !Number.isFinite(experience) || experience < 0 || experience > 70) {
    errors.experience = "Years of experience must be between 0 and 70.";
  }

  if (values.hospitalName.trim().length > 150) {
    errors.hospitalName = "Hospital or clinic name must be 150 characters or fewer.";
  }

  const feeRaw = String(values.consultationFee ?? "").trim();
  const fee = Number(feeRaw);
  if (!feeRaw || !Number.isFinite(fee) || fee < 0 || fee > 1000000) {
    errors.consultationFee = "Consultation fee must be between 0 and 10,00,000.";
  }

  const languages = splitCommaList(values.languages);
  if (languages.length > 20) {
    errors.languages = "Add no more than 20 languages.";
  } else if (languages.some((item) => item.length > 50)) {
    errors.languages = "Each language must be 50 characters or fewer.";
  }

  if (values.bio.trim().length > 2000) {
    errors.bio = "Biography must be 2000 characters or fewer.";
  }

  if (!Array.isArray(values.workingDays) || values.workingDays.length === 0) {
    errors.workingDays = "Select at least one working day.";
  }

  ["availableFrom", "availableTo", "morningStart", "morningEnd", "eveningStart", "eveningEnd"].forEach(
    (field) => {
      if (!TIME_REGEX.test(values[field])) {
        errors[field] = "Enter a valid time.";
      }
    }
  );

  if (
    !errors.availableFrom &&
    !errors.availableTo &&
    values.availableFrom >= values.availableTo
  ) {
    errors.availableTo = "Available end time must be after start time.";
  }

  if (
    values.morningSessionEnabled &&
    !errors.morningStart &&
    !errors.morningEnd &&
    values.morningStart >= values.morningEnd
  ) {
    errors.morningEnd = "Morning session end time must be after start time.";
  }

  if (
    values.eveningSessionEnabled &&
    !errors.eveningStart &&
    !errors.eveningEnd &&
    values.eveningStart >= values.eveningEnd
  ) {
    errors.eveningEnd = "Evening session end time must be after start time.";
  }

  const durationRaw = String(values.consultationDuration ?? "").trim();
  const duration = Number(durationRaw);
  if (
    !durationRaw ||
    !Number.isFinite(duration) ||
    !Number.isInteger(duration) ||
    duration < 5 ||
    duration > 240
  ) {
    errors.consultationDuration = "Consultation duration must be between 5 and 240 minutes.";
  }

  if (photoFile) {
    if (!ALLOWED_PHOTO_TYPES.includes(photoFile.type)) {
      errors.profilePhoto = "Profile photo must be a JPG, PNG or WEBP image.";
    } else if (photoFile.size > MAX_PHOTO_SIZE) {
      errors.profilePhoto = "Profile photo must be 5MB or smaller.";
    }
  }

  return errors;
};

function InfoItem({ icon: Icon, label, value, fullWidth = false, children }) {
  const isEmpty = !children && (!value || value === "Not added");
  return (
    <div className={`dp-info-item ${fullWidth ? "dp-info-item-full" : ""}`}>
      <span className="dp-info-icon" aria-hidden="true">
        <Icon size={17} />
      </span>
      <div className="dp-info-copy">
        <span className="dp-info-label">{label}</span>
        {children || (
          <p className={`dp-info-value ${isEmpty ? "dp-empty" : ""}`}>
            {isEmpty ? "Not added" : value}
          </p>
        )}
      </div>
    </div>
  );
}

export default function DoctorProfile() {
  const { user, login: updateAuthSession } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState(null);
  const [formErrors, setFormErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [serviceSlotTab, setServiceSlotTab] = useState("video");
  const [serviceWeek, setServiceWeek] = useState(() => {
    const now = new Date();
    const monday = new Date(now);
    monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
    monday.setHours(0, 0, 0, 0);
    return monday;
  });
  const [serviceSlots, setServiceSlots] = useState({});
  const [serviceDragging, setServiceDragging] = useState(null);
  const [serviceEditing, setServiceEditing] = useState(null);
  const [serviceMessage, setServiceMessage] = useState("");
  const [serviceTimezone, setServiceTimezone] = useState("Asia/Kolkata");
  const [calendarNow, setCalendarNow] = useState(new Date());
  const [copySourceDay, setCopySourceDay] = useState(0);
  const [editingServiceSlot, setEditingServiceSlot] = useState(null);
  const initializedServiceSchedules = useRef(new Set());
  const fileInputRef = useRef(null);

  const fetchProfile = async () => {
    setLoading(true);
    setLoadError("");
    const token = localStorage.getItem("token");
    if (!token) {
      setLoadError("Your session has expired. Please log in again.");
      setLoading(false);
      return;
    }
    try {
      const response = await axios.get(PROFILE_API, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (response.data?.success && response.data.doctor) {
        setProfile(response.data.doctor);
        const stored = {};
        for (const slot of response.data.doctor.serviceSlotSchedules || []) {
          const date = new Date();
          const dayOffset = (slot.dayOfWeek - date.getDay() + 7) % 7;
          date.setDate(date.getDate() + dayOffset);
          const key = `${slot.consultationType}:${toDateKey(date)}`;
          stored[key] = [...(stored[key] || []), { startTime: slot.startTime, endTime: slot.endTime, isBlocked: slot.isBlocked }];
        }
        setServiceSlots((current) => ({ ...stored, ...current }));
        if (!(response.data.doctor.serviceSlotSchedules || []).some((slot) => slot.consultationType === serviceSlotTab) && !initializedServiceSchedules.current.has(serviceSlotTab)) {
          initializedServiceSchedules.current.add(serviceSlotTab);
          const initial = {};
          weekDays.forEach((day) => {
            const weekday = WEEK_DAYS[(day.getDay() + 6) % 7];
            const working = !response.data.doctor.workingDays?.length || response.data.doctor.workingDays.includes(weekday);
            const duration = Number(response.data.doctor.consultationDuration) || 30;
            const mins = (time) => { const [h, m] = String(time || "").split(":").map(Number); return h * 60 + m; };
            const fmt = (value) => `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
            const generated = [];
            if (working) [[response.data.doctor.morningSessionEnabled !== false, response.data.doctor.morningStart || "09:00", response.data.doctor.morningEnd || "12:00"], [response.data.doctor.eveningSessionEnabled !== false, response.data.doctor.eveningStart || "16:00", response.data.doctor.eveningEnd || "20:00"]].forEach(([enabled, start, end]) => {
              if (!enabled) return;
              for (let minute = mins(start); minute + duration <= mins(end); minute += duration) generated.push({ startTime: fmt(minute), endTime: fmt(minute + duration), isBlocked: false });
            });
            initial[`${serviceSlotTab}:${toDateKey(day)}`] = generated;
          });
          setServiceSlots((current) => ({ ...current, ...initial }));
        }
      } else {
        setLoadError(response.data?.message || "Unable to load doctor profile.");
      }
    } catch (error) {
      setLoadError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load doctor profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const serviceTypes = [
    ["video", "Video Consultation"],
    ["phone", "Phone Consultation"],
    ["clinic", "Clinic Consultation"],
    ["home-visit", "Home Visit Consultation"]
  ];
  useEffect(() => {
    const timer = window.setInterval(() => setCalendarNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const toDateKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(serviceWeek);
    day.setDate(serviceWeek.getDate() + index);
    return day;
  });
  const slotsForDay = (date) => {
    const key = `${serviceSlotTab}:${toDateKey(date)}`;
    const dayOfWeek = date.getDay();
    const savedSlots = (profile?.serviceSlotSchedules || []).filter((slot) => slot.consultationType === serviceSlotTab && slot.dayOfWeek === dayOfWeek && slot.isConfigured !== false && slot.startTime && slot.endTime);
    if (Object.hasOwn(serviceSlots, key)) return serviceSlots[key];
    if (savedSlots.length || (profile?.serviceSlotSchedules || []).some((slot) => slot.consultationType === serviceSlotTab && slot.dayOfWeek === dayOfWeek && slot.isConfigured !== false)) return savedSlots.map((slot) => ({ startTime: slot.startTime, endTime: slot.endTime, isBlocked: false }));
    const currentProfile = profile || {};
    const duration = Number(currentProfile.consultationDuration) || 30;
    const asMinutes = (time) => { const [h, m] = String(time || "").split(":").map(Number); return h * 60 + m; };
    const display = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
    const weekday = WEEK_DAYS[(date.getDay() + 6) % 7];
    if (currentProfile.workingDays?.length && !currentProfile.workingDays.includes(weekday)) return [];
    const output = [];
    [[currentProfile.morningSessionEnabled !== false, currentProfile.morningStart || "09:00", currentProfile.morningEnd || "12:00"], [currentProfile.eveningSessionEnabled !== false, currentProfile.eveningStart || "16:00", currentProfile.eveningEnd || "20:00"]].forEach(([enabled, start, end]) => {
      if (!enabled) return;
      for (let minute = asMinutes(start); minute + duration <= asMinutes(end); minute += duration) output.push({ startTime: display(minute), endTime: display(minute + duration), isBlocked: false });
    });
    return output;
  };

  const persistServiceSlots = async (next) => {
    setServiceSlots(next);
    setServiceMessage("Saving schedule…");
    try {
      const token = localStorage.getItem("token");
      const entries = weekDays.flatMap((day) => {
        const dayKey = `${serviceSlotTab}:${toDateKey(day)}`;
        const daySlots = Object.hasOwn(next, dayKey) ? next[dayKey] : slotsForDay(day);
        return daySlots.length ? daySlots.map((slot) => ({ date: toDateKey(day), startTime: slot.startTime, endTime: slot.endTime, isBlocked: Boolean(slot.isBlocked) })) : [{ date: toDateKey(day), startTime: "", endTime: "", isBlocked: true }];
      });
      const response = await axios.put(`${API_BASE}/api/profile/doctor/service-slots`, { consultationType: serviceSlotTab, timezone: serviceTimezone, slots: entries }, { headers: { Authorization: `Bearer ${token}` } });
      if (response.data?.success) {
        setProfile((current) => ({ ...current, serviceSlotSchedules: response.data.slots || [] }));
        setServiceMessage("Service slots saved and patient booking updated.");
      }
      else setServiceMessage("Unable to save service slots.");
    } catch (error) {
      setServiceMessage(error.response?.data?.message || "Unable to save service slots.");
    }
  };

  const updateDaySlots = (date, updater) => {
    const key = `${serviceSlotTab}:${toDateKey(date)}`;
    const next = { ...serviceSlots, [key]: updater(serviceSlots[key] || slotsForDay(date)) };
    persistServiceSlots(next);
  };

  const beginCalendarDrag = (event, date) => {
    if (event.target.closest(".dp-service-event")) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const minute = Math.max(0, Math.min(23 * 60 + 30, Math.floor(((event.clientY - bounds.top) / bounds.height * 48)) * 30));
    setServiceDragging({ date, start: minute, current: minute });
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveCalendarDrag = (event) => {
    if (!serviceDragging) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const minute = Math.max(0, Math.min(23 * 60 + 30, Math.floor(((event.clientY - bounds.top) / bounds.height * 48)) * 30));
    setServiceDragging((current) => current ? { ...current, current: minute } : null);
  };
  const finishCalendarDrag = () => {
    if (serviceEditing) {
      const end = Math.max(serviceEditing.start + 30, serviceEditing.current);
      const display = (minute) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
      updateDaySlots(serviceEditing.date, (slots) => slots.map((slot, index) => index === serviceEditing.index ? { ...slot, ...(serviceEditing.mode === "resize" ? { endTime: display(Math.min(end, 1260)) } : { startTime: display(Math.min(serviceEditing.current, 1260 - (serviceEditing.end - serviceEditing.start))), endTime: display(Math.min(serviceEditing.current + serviceEditing.end - serviceEditing.start, 1260)) }) } : slot));
      setServiceEditing(null);
      return;
    }
    if (!serviceDragging) return;
    const start = Math.min(serviceDragging.start, serviceDragging.current);
    const end = Math.max(serviceDragging.start, serviceDragging.current) + 30;
    const display = (minute) => `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
    updateDaySlots(serviceDragging.date, (slots) => [...slots, { startTime: display(start), endTime: display(Math.min(end, 1440)), isBlocked: false }].sort((a, b) => a.startTime.localeCompare(b.startTime)));
    setServiceDragging(null);
  };

  const copyServiceDay = (sourceDate) => {
    const source = slotsForDay(sourceDate);
    const next = { ...serviceSlots };
    weekDays.forEach((day) => { if (toDateKey(day) !== toDateKey(sourceDate)) next[`${serviceSlotTab}:${toDateKey(day)}`] = source.map((slot) => ({ ...slot })); });
    persistServiceSlots(next);
  };
  const markDayOff = (date) => updateDaySlots(date, () => []);

  useEffect(() => {
    if (!user || user.role !== "doctor") {
      setLoading(false);
      return;
    }
    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, user?._id, user?.role]);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = setTimeout(() => setSuccessMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  useEffect(() => {
    if (!isEditing) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isEditing]);

  useEffect(
    () => () => {
      if (photoPreview?.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreview);
      }
    },
    [photoPreview]
  );

  const openEdit = () => {
    if (!profile) return;
    if (photoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setForm(buildFormFromProfile(profile));
    setFormErrors({});
    setFormError("");
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setSuccessMessage("");
    setIsEditing(true);
  };

  const closeEdit = () => {
    if (photoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setFormErrors({});
    setFormError("");
    setIsEditing(false);
  };

  const clearFieldError = (field) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setFormError("");
  };

  const updateForm = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    clearFieldError(field);
  };

  const toggleWorkingDay = (day) => {
    setForm((prev) => {
      const exists = prev.workingDays.includes(day);
      const nextDays = exists
        ? prev.workingDays.filter((item) => item !== day)
        : WEEK_DAYS.filter((item) => item === day || prev.workingDays.includes(item));
      return { ...prev, workingDays: nextDays };
    });
    clearFieldError("workingDays");
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      setFormErrors((prev) => ({
        ...prev,
        profilePhoto: "Profile photo must be a JPG, PNG or WEBP image."
      }));
      event.target.value = "";
      return;
    }
    if (file.size > MAX_PHOTO_SIZE) {
      setFormErrors((prev) => ({
        ...prev,
        profilePhoto: "Profile photo must be 5MB or smaller."
      }));
      event.target.value = "";
      return;
    }
    if (photoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    clearFieldError("profilePhoto");
  };

  const clearSelectedPhoto = () => {
    if (photoPreview?.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreview);
    }
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    clearFieldError("profilePhoto");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const validationErrors = validateForm(form, photoFile);
    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      setFormError("Please fix the highlighted fields before saving.");
      return;
    }

    setSaving(true);
    setFormError("");
    setFormErrors({});

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setFormError("Your session has expired. Please log in again.");
        return;
      }

      const payload = new FormData();
      payload.append("name", form.name.trim());
      payload.append("email", form.email.trim());
      payload.append("phone", form.phone.trim());
      payload.append("gender", form.gender);
      payload.append("dateOfBirth", form.dateOfBirth);
      payload.append("address", form.address.trim());
      payload.append("registrationNumber", form.registrationNumber.trim());
      payload.append("qualifications", JSON.stringify(splitCommaList(form.qualifications)));
      payload.append("specialization", form.specialization.trim());
      payload.append("experience", String(form.experience).trim());
      payload.append("hospitalName", form.hospitalName.trim());
      payload.append("consultationFee", String(form.consultationFee).trim());
      payload.append("languages", JSON.stringify(splitCommaList(form.languages)));
      payload.append("bio", form.bio.trim());
      payload.append("isAvailable", String(Boolean(form.isAvailable)));
      payload.append("workingDays", JSON.stringify(form.workingDays));
      payload.append("availableFrom", form.availableFrom);
      payload.append("availableTo", form.availableTo);
      payload.append("morningSessionEnabled", String(Boolean(form.morningSessionEnabled)));
      payload.append("morningStart", form.morningStart);
      payload.append("morningEnd", form.morningEnd);
      payload.append("eveningSessionEnabled", String(Boolean(form.eveningSessionEnabled)));
      payload.append("eveningStart", form.eveningStart);
      payload.append("eveningEnd", form.eveningEnd);
      payload.append("consultationDuration", String(form.consultationDuration).trim());
      if (photoFile) {
        payload.append("profilePhoto", photoFile);
      }

      const response = await axios.put(PROFILE_API, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.data?.success || !response.data.doctor) {
        throw new Error(response.data?.message || "Unable to update profile.");
      }

      const saved = response.data.doctor;
      setProfile(saved);

      const updatedSessionUser = {
        ...(user || {}),
        id: user?.id || saved.id,
        _id: user?._id || saved._id,
        name: saved.name,
        email: saved.email,
        role: saved.role || user?.role || "doctor",
        profilePhoto: saved.profilePhoto || "",
        isVerified: user?.isVerified ?? true
      };
      updateAuthSession({ token, user: updatedSessionUser });

      setSuccessMessage(response.data.message || "Profile updated successfully.");
      closeEdit();
    } catch (error) {
      const responseData = error.response?.data;
      if (responseData?.errors && typeof responseData.errors === "object") {
        setFormErrors(responseData.errors);
      }
      setFormError(
        responseData?.message || error.message || "Unable to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user || user.role !== "doctor") {
    return (
      <div className="doctor-profile-page">
        <div className="dp-state-card">
          <span className="dp-state-icon">
            <ShieldCheck size={26} />
          </span>
          <h2>Doctor profile</h2>
          <p>Doctor profile is available for doctor accounts.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="doctor-profile-page">
        <div className="dp-state-card">
          <Loader2 size={28} className="dp-spin" />
          <h2>Loading your profile</h2>
          <p>Fetching your professional details from the database...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="doctor-profile-page">
        <div className="dp-state-card dp-state-error" role="alert">
          <span className="dp-state-icon">
            <AlertCircle size={26} />
          </span>
          <h2>Unable to load profile</h2>
          <p>{loadError}</p>
          <button type="button" className="dp-btn dp-btn-primary" onClick={fetchProfile}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const qualificationsText = (profile.qualifications || []).join(", ");
  const workingDays = WEEK_DAYS.filter((day) => (profile.workingDays || []).includes(day));
  const hasPhoto = Boolean(profile.profilePhoto);
  const modalPhoto = photoPreview || resolvePhotoUrl(profile.profilePhoto);
  const todayString = getTodayString();

  return (
    <div className="doctor-profile-page">
      <div className="dp-header-section">
        <div>
          <p className="dp-header-eyebrow">PROFESSIONAL INFORMATION</p>
          <h1>Doctor Profile</h1>
          <p className="dp-header-subtitle">
            Manage your professional profile and practice information.
          </p>
        </div>
      </div>

      <div className={`dp-header-card ${profile.isAvailable ? "" : "is-unavailable"}`}>
        <div className="dp-header-main">
          <div className="dp-header-avatar">
            {hasPhoto ? (
              <img
                src={resolvePhotoUrl(profile.profilePhoto)}
                alt={`${profile.name} profile`}
                className="dp-header-photo"
              />
            ) : (
              <div className="dp-header-photo dp-photo-fallback" aria-label="Doctor initials">
                {getInitials(profile.name)}
              </div>
            )}
          </div>

          <div className="dp-header-info">
            <div className="dp-header-title-row">
              <h2>{profile.name}</h2>
              <span
                className={`dp-status-badge ${profile.isAvailable ? "available" : "unavailable"}`}
              >
                <span className="dp-status-dot" aria-hidden="true" />
                {profile.isAvailable ? "Available" : "Unavailable"}
              </span>
            </div>

            <p className="dp-header-specialty">
              {profile.specialization || "Specialization not added"}
            </p>

            <div className="dp-header-meta">
              <span>
                <GraduationCap size={14} aria-hidden="true" />
                {qualificationsText || "Qualification not added"}
              </span>
              <span>
                <Briefcase size={14} aria-hidden="true" />
                {profile.experience === null || profile.experience === undefined
                  ? "Experience not added"
                  : `${formatExperience(profile.experience)} Experience`}
              </span>
              <span>
                <Building2 size={14} aria-hidden="true" />
                {profile.hospitalName || "Hospital / clinic not added"}
              </span>
            </div>
          </div>
        </div>

        <div className="dp-header-actions">
          <button type="button" className="dp-edit-btn" onClick={openEdit}>
            <Edit3 size={16} aria-hidden="true" />
            Edit Profile
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="dp-alert dp-alert-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{successMessage}</span>
          <button
            type="button"
            className="dp-alert-close"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="dp-content-grid">
        <div className="dp-main-column">
          <section className="dp-card" aria-labelledby="dp-personal-heading">
            <div className="dp-card-header">
              <span className="dp-card-icon blue" aria-hidden="true">
                <User size={20} />
              </span>
              <div>
                <h2 id="dp-personal-heading">Personal Information</h2>
                <p>Contact and identity details</p>
              </div>
            </div>

            <div className="dp-info-grid">
              <InfoItem icon={User} label="Full Name" value={profile.name} />
              <InfoItem icon={Mail} label="Email Address" value={profile.email} />
              <InfoItem icon={Phone} label="Mobile Number" value={profile.phone} />
              <InfoItem icon={User} label="Gender" value={profile.gender} />
              <InfoItem
                icon={Calendar}
                label="Date of Birth"
                value={profile.dateOfBirth ? formatDate(profile.dateOfBirth) : ""}
              />
              <InfoItem icon={MapPin} label="Address" value={profile.address} fullWidth />
            </div>
          </section>

          <section className="dp-card" aria-labelledby="dp-professional-heading">
            <div className="dp-card-header">
              <span className="dp-card-icon teal" aria-hidden="true">
                <Stethoscope size={20} />
              </span>
              <div>
                <h2 id="dp-professional-heading">Professional Information</h2>
                <p>Medical credentials and practice details</p>
              </div>
            </div>

            <div className="dp-info-grid">
              <InfoItem
                icon={ShieldCheck}
                label="Doctor Registration Number"
                value={profile.registrationNumber}
              />
              <InfoItem
                icon={GraduationCap}
                label="Medical Degree / Qualification"
                value={qualificationsText}
              />
              <InfoItem
                icon={Stethoscope}
                label="Specialization"
                value={profile.specialization}
              />
              <InfoItem
                icon={Briefcase}
                label="Years of Experience"
                value={formatExperience(profile.experience)}
              />
              <InfoItem
                icon={Building2}
                label="Hospital / Clinic Name"
                value={profile.hospitalName}
              />
              <InfoItem
                icon={IndianRupee}
                label="Consultation Fees"
                value={formatFee(profile.consultationFee)}
              />
              <InfoItem icon={Languages} label="Languages Known" fullWidth>
                {(profile.languages || []).length > 0 ? (
                  <div className="dp-tag-list">
                    {profile.languages.map((language) => (
                      <span className="dp-tag" key={language}>
                        {language}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="dp-info-value dp-empty">Not added</p>
                )}
              </InfoItem>
              <InfoItem icon={FileText} label="Professional Biography / About Doctor" fullWidth>
                {profile.bio ? (
                  <p className="dp-bio-text">{profile.bio}</p>
                ) : (
                  <p className="dp-info-value dp-empty">Not added</p>
                )}
              </InfoItem>
            </div>
          </section>
        </div>

        <aside className="dp-side-column">
          <section className="dp-card dp-availability-card" aria-labelledby="dp-availability-heading">
            <div className="dp-card-header">
              <span className="dp-card-icon indigo" aria-hidden="true">
                <CalendarDays size={20} />
              </span>
              <div>
                <h2 id="dp-availability-heading">Availability &amp; Schedule</h2>
                <p>Consultation timings and appointment status</p>
              </div>
            </div>

            <div className="dp-status-grid">
              <div
                className={`dp-status-panel ${profile.isAvailable ? "available" : "unavailable"}`}
              >
                <span className="dp-status-panel-label">Availability Status</span>
                <strong>
                  <span className="dp-status-dot" aria-hidden="true" />
                  {profile.isAvailable ? "Available" : "Unavailable"}
                </strong>
              </div>
              <div
                className={`dp-status-panel ${profile.isAvailable ? "available" : "unavailable"}`}
              >
                <span className="dp-status-panel-label">Appointment Availability</span>
                <strong>
                  {profile.isAvailable ? "Accepting appointments" : "Not accepting appointments"}
                </strong>
              </div>
            </div>

            <div className="dp-schedule-block">
              <div className="dp-block-heading">
                <CalendarDays size={16} aria-hidden="true" />
                <span>Working Days</span>
              </div>
              {workingDays.length > 0 ? (
                <div className="dp-day-list">
                  {workingDays.map((day) => (
                    <span className="dp-day-chip" key={day}>
                      {day}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="dp-info-value dp-empty">Not set</p>
              )}
            </div>

            <div className="dp-schedule-block">
              <div className="dp-block-heading">
                <Clock size={16} aria-hidden="true" />
                <span>Available Time</span>
              </div>
              <div className="dp-time-highlight">
                {formatTime(profile.availableFrom)} <span aria-hidden="true">–</span>{" "}
                {formatTime(profile.availableTo)}
              </div>
            </div>

            <div className="dp-sessions-list">
              <div
                className={`dp-session-card ${profile.morningSessionEnabled ? "" : "is-inactive"}`}
              >
                <span className="dp-session-icon morning" aria-hidden="true">
                  <Sun size={18} />
                </span>
                <div className="dp-session-copy">
                  <span className="dp-session-label">Morning Session</span>
                  <strong>
                    {profile.morningSessionEnabled
                      ? `${formatTime(profile.morningStart)} – ${formatTime(profile.morningEnd)}`
                      : "Not available"}
                  </strong>
                </div>
              </div>

              <div
                className={`dp-session-card ${profile.eveningSessionEnabled ? "" : "is-inactive"}`}
              >
                <span className="dp-session-icon evening" aria-hidden="true">
                  <Moon size={18} />
                </span>
                <div className="dp-session-copy">
                  <span className="dp-session-label">Evening Session</span>
                  <strong>
                    {profile.eveningSessionEnabled
                      ? `${formatTime(profile.eveningStart)} – ${formatTime(profile.eveningEnd)}`
                      : "Not available"}
                  </strong>
                </div>
              </div>
            </div>

            <div className="dp-duration-row">
              <span className="dp-info-icon" aria-hidden="true">
                <Timer size={17} />
              </span>
              <div className="dp-info-copy">
                <span className="dp-info-label">Consultation Duration</span>
                <p className="dp-info-value">{profile.consultationDuration} minutes</p>
              </div>
            </div>
          </section>
        </aside>
      </div>

      {isEditing && form && (
        <div
          className="dp-modal-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) closeEdit();
          }}
        >
          <div
            className="dp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dp-edit-title"
          >
            <div className="dp-modal-header">
              <div>
                <h2 id="dp-edit-title">Edit Doctor Profile</h2>
                <p>Update your personal details, professional credentials and consultation schedule.</p>
              </div>
              <button
                type="button"
                className="dp-modal-close"
                onClick={closeEdit}
                disabled={saving}
                aria-label="Close edit profile"
              >
                <X size={20} />
              </button>
            </div>

            <form className="dp-edit-form" onSubmit={handleSubmit} noValidate>
              <div className="dp-modal-body">
                {formError && (
                  <div className="dp-alert dp-alert-error" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                <section className="dp-form-section" aria-labelledby="dp-edit-photo-heading">
                  <div className="dp-photo-editor">
                    <div className="dp-photo-preview">
                      {modalPhoto ? (
                        <img src={modalPhoto} alt="Profile preview" />
                      ) : (
                        <span>{getInitials(form.name || profile.name)}</span>
                      )}
                    </div>
                    <div className="dp-photo-controls">
                      <h3 id="dp-edit-photo-heading">Profile Photo</h3>
                      <p>Upload a clear professional photo. JPG, PNG or WEBP, maximum 5MB.</p>
                      <div className="dp-photo-actions">
                        <label
                          htmlFor="dp-photo-input"
                          className="dp-btn dp-btn-secondary dp-upload-btn"
                        >
                          <Camera size={16} aria-hidden="true" />
                          {modalPhoto ? "Change Photo" : "Upload Photo"}
                        </label>
                        <input
                          ref={fileInputRef}
                          id="dp-photo-input"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="dp-file-input"
                          onChange={handlePhotoChange}
                        />
                        {photoFile && (
                          <button
                            type="button"
                            className="dp-link-btn"
                            onClick={clearSelectedPhoto}
                          >
                            Remove selected photo
                          </button>
                        )}
                      </div>
                      {photoFile && <span className="dp-photo-name">{photoFile.name}</span>}
                      {formErrors.profilePhoto && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.profilePhoto}
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                <section className="dp-form-section" aria-labelledby="dp-edit-personal-heading">
                  <div className="dp-form-section-header">
                    <span className="dp-form-section-icon blue" aria-hidden="true">
                      <User size={17} />
                    </span>
                    <h3 id="dp-edit-personal-heading">Personal Information</h3>
                  </div>

                  <div className="dp-form-grid">
                    <div className="dp-field">
                      <label htmlFor="dp-name">
                        Full Name <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-name"
                        type="text"
                        className={`dp-input ${formErrors.name ? "has-error" : ""}`}
                        value={form.name}
                        onChange={(event) => updateForm("name", event.target.value)}
                        maxLength={120}
                        autoFocus
                        aria-invalid={Boolean(formErrors.name)}
                      />
                      {formErrors.name && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.name}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-email">
                        Email Address <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-email"
                        type="email"
                        className={`dp-input ${formErrors.email ? "has-error" : ""}`}
                        value={form.email}
                        onChange={(event) => updateForm("email", event.target.value)}
                        aria-invalid={Boolean(formErrors.email)}
                      />
                      {formErrors.email && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.email}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-phone">Mobile Number</label>
                      <input
                        id="dp-phone"
                        type="tel"
                        className={`dp-input ${formErrors.phone ? "has-error" : ""}`}
                        value={form.phone}
                        onChange={(event) => updateForm("phone", event.target.value)}
                        placeholder="+91 98765 43210"
                        maxLength={30}
                        aria-invalid={Boolean(formErrors.phone)}
                      />
                      {formErrors.phone && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.phone}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-gender">Gender</label>
                      <select
                        id="dp-gender"
                        className={`dp-input ${formErrors.gender ? "has-error" : ""}`}
                        value={form.gender}
                        onChange={(event) => updateForm("gender", event.target.value)}
                        aria-invalid={Boolean(formErrors.gender)}
                      >
                        <option value="">Select gender</option>
                        {GENDER_OPTIONS.map((option) => (
                          <option value={option} key={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      {formErrors.gender && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.gender}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-dob">Date of Birth</label>
                      <DatePicker
                        id="dp-dob"
                        value={form.dateOfBirth}
                        onChange={(value) => updateForm("dateOfBirth", value)}
                        max={todayString}
                        placeholder="DD/MM/YYYY"
                        ariaLabel="Date of Birth"
                        ariaInvalid={Boolean(formErrors.dateOfBirth)}
                        ariaDescribedBy={
                          formErrors.dateOfBirth ? "dp-dob-error" : undefined
                        }
                        triggerClassName={
                          formErrors.dateOfBirth ? "has-error" : ""
                        }
                      />
                      {formErrors.dateOfBirth && (
                        <span
                          className="dp-field-error"
                          id="dp-dob-error"
                          role="alert"
                        >
                          {formErrors.dateOfBirth}
                        </span>
                      )}
                    </div>

                    <div className="dp-field dp-field-full">
                      <label htmlFor="dp-address">Address</label>
                      <textarea
                        id="dp-address"
                        rows={2}
                        className={`dp-input dp-textarea ${formErrors.address ? "has-error" : ""}`}
                        value={form.address}
                        onChange={(event) => updateForm("address", event.target.value)}
                        maxLength={500}
                        aria-invalid={Boolean(formErrors.address)}
                      />
                      {formErrors.address && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.address}
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                <section className="dp-form-section" aria-labelledby="dp-edit-professional-heading">
                  <div className="dp-form-section-header">
                    <span className="dp-form-section-icon teal" aria-hidden="true">
                      <Stethoscope size={17} />
                    </span>
                    <h3 id="dp-edit-professional-heading">Professional Information</h3>
                  </div>

                  <div className="dp-form-grid">
                    <div className="dp-field">
                      <label htmlFor="dp-registration">Doctor Registration Number</label>
                      <input
                        id="dp-registration"
                        type="text"
                        className={`dp-input ${formErrors.registrationNumber ? "has-error" : ""}`}
                        value={form.registrationNumber}
                        onChange={(event) => updateForm("registrationNumber", event.target.value)}
                        maxLength={60}
                        aria-invalid={Boolean(formErrors.registrationNumber)}
                      />
                      {formErrors.registrationNumber && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.registrationNumber}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-specialization">
                        Specialization <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-specialization"
                        type="text"
                        className={`dp-input ${formErrors.specialization ? "has-error" : ""}`}
                        value={form.specialization}
                        onChange={(event) => updateForm("specialization", event.target.value)}
                        maxLength={120}
                        aria-invalid={Boolean(formErrors.specialization)}
                      />
                      {formErrors.specialization && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.specialization}
                        </span>
                      )}
                    </div>

                    <div className="dp-field dp-field-full">
                      <label htmlFor="dp-qualifications">
                        Medical Degree / Qualification <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-qualifications"
                        type="text"
                        className={`dp-input ${formErrors.qualifications ? "has-error" : ""}`}
                        value={form.qualifications}
                        onChange={(event) => updateForm("qualifications", event.target.value)}
                        placeholder="e.g. MBBS, MD Internal Medicine"
                        aria-invalid={Boolean(formErrors.qualifications)}
                      />
                      <span className="dp-field-hint">
                        Separate multiple qualifications with commas.
                      </span>
                      {formErrors.qualifications && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.qualifications}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-experience">
                        Years of Experience <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-experience"
                        type="number"
                        min="0"
                        max="70"
                        step="1"
                        className={`dp-input ${formErrors.experience ? "has-error" : ""}`}
                        value={form.experience}
                        onChange={(event) => updateForm("experience", event.target.value)}
                        aria-invalid={Boolean(formErrors.experience)}
                      />
                      {formErrors.experience && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.experience}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-fee">
                        Consultation Fees (₹) <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-fee"
                        type="number"
                        min="0"
                        max="1000000"
                        step="1"
                        className={`dp-input ${formErrors.consultationFee ? "has-error" : ""}`}
                        value={form.consultationFee}
                        onChange={(event) => updateForm("consultationFee", event.target.value)}
                        aria-invalid={Boolean(formErrors.consultationFee)}
                      />
                      {formErrors.consultationFee && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.consultationFee}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-hospital">Hospital / Clinic Name</label>
                      <input
                        id="dp-hospital"
                        type="text"
                        className={`dp-input ${formErrors.hospitalName ? "has-error" : ""}`}
                        value={form.hospitalName}
                        onChange={(event) => updateForm("hospitalName", event.target.value)}
                        maxLength={150}
                        aria-invalid={Boolean(formErrors.hospitalName)}
                      />
                      {formErrors.hospitalName && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.hospitalName}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-languages">Languages Known</label>
                      <input
                        id="dp-languages"
                        type="text"
                        className={`dp-input ${formErrors.languages ? "has-error" : ""}`}
                        value={form.languages}
                        onChange={(event) => updateForm("languages", event.target.value)}
                        placeholder="e.g. English, Hindi, Gujarati"
                        aria-invalid={Boolean(formErrors.languages)}
                      />
                      <span className="dp-field-hint">Separate languages with commas.</span>
                      {formErrors.languages && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.languages}
                        </span>
                      )}
                    </div>

                    <div className="dp-field dp-field-full">
                      <label htmlFor="dp-bio">Professional Biography / About Doctor</label>
                      <textarea
                        id="dp-bio"
                        rows={4}
                        className={`dp-input dp-textarea ${formErrors.bio ? "has-error" : ""}`}
                        value={form.bio}
                        onChange={(event) => updateForm("bio", event.target.value)}
                        maxLength={2000}
                        placeholder="Share your clinical experience, areas of expertise and approach to patient care."
                        aria-invalid={Boolean(formErrors.bio)}
                      />
                      {formErrors.bio && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.bio}
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                <section className="dp-form-section" aria-labelledby="dp-edit-availability-heading">
                  <div className="dp-form-section-header">
                    <span className="dp-form-section-icon indigo" aria-hidden="true">
                      <CalendarDays size={17} />
                    </span>
                    <h3 id="dp-edit-availability-heading">Availability &amp; Schedule</h3>
                  </div>

                  <div className="dp-toggle-panel">
                    <div className="dp-toggle-row">
                      <div>
                        <label htmlFor="dp-available-toggle">Availability Status</label>
                        <p>Show whether you are currently accepting appointments.</p>
                      </div>
                      <label className="dp-switch">
                        <input
                          id="dp-available-toggle"
                          type="checkbox"
                          checked={form.isAvailable}
                          onChange={(event) => updateForm("isAvailable", event.target.checked)}
                        />
                        <span className="dp-switch-slider" aria-hidden="true" />
                      </label>
                    </div>
                  </div>

                  <div className="dp-field dp-field-full">
                    <label>
                      Working Days <span className="dp-required">*</span>
                    </label>
                    <div className="dp-day-selector">
                      {WEEK_DAYS.map((day) => {
                        const selected = form.workingDays.includes(day);
                        return (
                          <label
                            key={day}
                            className={`dp-day-option ${selected ? "selected" : ""}`}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={() => toggleWorkingDay(day)}
                            />
                            <span>{day}</span>
                          </label>
                        );
                      })}
                    </div>
                    {formErrors.workingDays && (
                      <span className="dp-field-error" role="alert">
                        {formErrors.workingDays}
                      </span>
                    )}
                  </div>

                  <div className="dp-form-grid">
                    <div className="dp-field">
                      <label htmlFor="dp-available-from">
                        Available From <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-available-from"
                        type="time"
                        className={`dp-input ${formErrors.availableFrom ? "has-error" : ""}`}
                        value={form.availableFrom}
                        onChange={(event) => updateForm("availableFrom", event.target.value)}
                        aria-invalid={Boolean(formErrors.availableFrom)}
                      />
                      {formErrors.availableFrom && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.availableFrom}
                        </span>
                      )}
                    </div>

                    <div className="dp-field">
                      <label htmlFor="dp-available-to">
                        Available To <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-available-to"
                        type="time"
                        className={`dp-input ${formErrors.availableTo ? "has-error" : ""}`}
                        value={form.availableTo}
                        onChange={(event) => updateForm("availableTo", event.target.value)}
                        aria-invalid={Boolean(formErrors.availableTo)}
                      />
                      {formErrors.availableTo && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.availableTo}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="dp-session-editor">
                    <div className="dp-session-editor-head">
                      <div className="dp-session-editor-title">
                        <span className="dp-session-icon morning" aria-hidden="true">
                          <Sun size={18} />
                        </span>
                        <div>
                          <label htmlFor="dp-morning-toggle">Morning Session</label>
                          <p>Enable and set morning consultation hours.</p>
                        </div>
                      </div>
                      <label className="dp-switch">
                        <input
                          id="dp-morning-toggle"
                          type="checkbox"
                          checked={form.morningSessionEnabled}
                          onChange={(event) =>
                            updateForm("morningSessionEnabled", event.target.checked)
                          }
                        />
                        <span className="dp-switch-slider" aria-hidden="true" />
                      </label>
                    </div>
                    <div className="dp-form-grid dp-session-time-grid">
                      <div className="dp-field">
                        <label htmlFor="dp-morning-start">Start Time</label>
                        <input
                          id="dp-morning-start"
                          type="time"
                          className={`dp-input ${formErrors.morningStart ? "has-error" : ""}`}
                          value={form.morningStart}
                          onChange={(event) => updateForm("morningStart", event.target.value)}
                          disabled={!form.morningSessionEnabled}
                          aria-invalid={Boolean(formErrors.morningStart)}
                        />
                        {formErrors.morningStart && (
                          <span className="dp-field-error" role="alert">
                            {formErrors.morningStart}
                          </span>
                        )}
                      </div>
                      <div className="dp-field">
                        <label htmlFor="dp-morning-end">End Time</label>
                        <input
                          id="dp-morning-end"
                          type="time"
                          className={`dp-input ${formErrors.morningEnd ? "has-error" : ""}`}
                          value={form.morningEnd}
                          onChange={(event) => updateForm("morningEnd", event.target.value)}
                          disabled={!form.morningSessionEnabled}
                          aria-invalid={Boolean(formErrors.morningEnd)}
                        />
                        {formErrors.morningEnd && (
                          <span className="dp-field-error" role="alert">
                            {formErrors.morningEnd}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="dp-session-editor">
                    <div className="dp-session-editor-head">
                      <div className="dp-session-editor-title">
                        <span className="dp-session-icon evening" aria-hidden="true">
                          <Moon size={18} />
                        </span>
                        <div>
                          <label htmlFor="dp-evening-toggle">Evening Session</label>
                          <p>Enable and set evening consultation hours.</p>
                        </div>
                      </div>
                      <label className="dp-switch">
                        <input
                          id="dp-evening-toggle"
                          type="checkbox"
                          checked={form.eveningSessionEnabled}
                          onChange={(event) =>
                            updateForm("eveningSessionEnabled", event.target.checked)
                          }
                        />
                        <span className="dp-switch-slider" aria-hidden="true" />
                      </label>
                    </div>
                    <div className="dp-form-grid dp-session-time-grid">
                      <div className="dp-field">
                        <label htmlFor="dp-evening-start">Start Time</label>
                        <input
                          id="dp-evening-start"
                          type="time"
                          className={`dp-input ${formErrors.eveningStart ? "has-error" : ""}`}
                          value={form.eveningStart}
                          onChange={(event) => updateForm("eveningStart", event.target.value)}
                          disabled={!form.eveningSessionEnabled}
                          aria-invalid={Boolean(formErrors.eveningStart)}
                        />
                        {formErrors.eveningStart && (
                          <span className="dp-field-error" role="alert">
                            {formErrors.eveningStart}
                          </span>
                        )}
                      </div>
                      <div className="dp-field">
                        <label htmlFor="dp-evening-end">End Time</label>
                        <input
                          id="dp-evening-end"
                          type="time"
                          className={`dp-input ${formErrors.eveningEnd ? "has-error" : ""}`}
                          value={form.eveningEnd}
                          onChange={(event) => updateForm("eveningEnd", event.target.value)}
                          disabled={!form.eveningSessionEnabled}
                          aria-invalid={Boolean(formErrors.eveningEnd)}
                        />
                        {formErrors.eveningEnd && (
                          <span className="dp-field-error" role="alert">
                            {formErrors.eveningEnd}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="dp-form-grid">
                    <div className="dp-field">
                      <label htmlFor="dp-duration">
                        Consultation Duration (Minutes) <span className="dp-required">*</span>
                      </label>
                      <input
                        id="dp-duration"
                        type="number"
                        min="5"
                        max="240"
                        step="1"
                        className={`dp-input ${formErrors.consultationDuration ? "has-error" : ""}`}
                        value={form.consultationDuration}
                        onChange={(event) =>
                          updateForm("consultationDuration", event.target.value)
                        }
                        aria-invalid={Boolean(formErrors.consultationDuration)}
                      />
                      <span className="dp-field-hint">Between 5 and 240 minutes.</span>
                      {formErrors.consultationDuration && (
                        <span className="dp-field-error" role="alert">
                          {formErrors.consultationDuration}
                        </span>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              <div className="dp-modal-footer">
                <button
                  type="button"
                  className="dp-btn dp-btn-secondary"
                  onClick={closeEdit}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="dp-btn dp-btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 size={16} className="dp-spin" aria-hidden="true" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={16} aria-hidden="true" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
