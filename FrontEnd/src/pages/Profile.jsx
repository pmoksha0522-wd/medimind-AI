import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  UserRound,
  Mail,
  Phone,
  PhoneCall,
  Droplet,
  MapPin,
  CalendarDays,
  HeartPulse,
  Stethoscope,
  Pill,
  FileText,
  TriangleAlert,
  AlertCircle,
  Edit3,
  CheckCircle2,
  X,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Camera,
  Upload,
  Save
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import DatePicker, { getTodayString } from "../components/DatePicker";
import "../styles/profile.css";

const API_BASE = "http://localhost:5000";
const PROFILE_API = `${API_BASE}/api/profile/patient`;
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const GENDER_OPTIONS = ["Male", "Female", "Other", "Prefer not to say"];
const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const resolvePhotoUrl = (photoUrl) => {
  if (!photoUrl) return "";
  if (/^https?:\/\//i.test(photoUrl) || photoUrl.startsWith("data:") || photoUrl.startsWith("blob:")) {
    return photoUrl;
  }
  return `${API_BASE}${photoUrl.startsWith("/") ? "" : "/"}${photoUrl}`;
};

const getInitials = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  return `${parts[0][0] || ""}${parts.length > 1 ? parts[parts.length - 1][0] || "" : ""}`.toUpperCase();
};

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

const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth || !isValidDateOfBirth(dateOfBirth)) return null;
  const [year, month, day] = dateOfBirth.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - year;
  const monthDiff = now.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
};

const formatDate = (value) => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return value || "";
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};

const formatAge = (age) => {
  if (age === null || age === undefined || age === "") return "";
  const numeric = Number(age);
  return Number.isFinite(numeric) ? `${numeric} yrs` : String(age);
};

const isValidPhone = (value) => {
  if (value.length > 30) return false;
  if (!/^[+\d][\d\s\-()]{5,24}$/.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
};

const buildFormFromProfile = (profile) => ({
  name: profile.name || "",
  email: profile.email || "",
  phone: profile.phone || "",
  dateOfBirth: profile.dateOfBirth || "",
  age: profile.age === null || profile.age === undefined ? "" : String(profile.age),
  gender: profile.gender || "",
  address: profile.address || "",
  bloodGroup: profile.bloodGroup || "",
  allergies: profile.allergies || "",
  medicalConditions: profile.medicalConditions || "",
  currentMedications: profile.currentMedications || "",
  previousMedicalHistory: profile.previousMedicalHistory || "",
  emergencyContact: profile.emergencyContact || ""
});

const validateForm = (values, photoFile) => {
  const errors = {};
  const name = String(values.name || "").trim();
  if (!name) {
    errors.name = "Full name is required.";
  } else if (name.length < 2 || name.length > 120) {
    errors.name = "Full name must be between 2 and 120 characters.";
  }

  const email = String(values.email || "").trim();
  if (!email) {
    errors.email = "Email address is required.";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  const phone = String(values.phone || "").trim();
  if (!phone) {
    errors.phone = "Mobile number is required to book an appointment.";
  } else if (!isValidPhone(phone)) {
    errors.phone = "Enter a valid mobile number (7 to 15 digits).";
  }

  const dob = String(values.dateOfBirth || "").trim();
  if (dob && !isValidDateOfBirth(dob)) {
    errors.dateOfBirth = "Enter a valid date of birth that is not in the future.";
  }

  const ageRaw = String(values.age ?? "").trim();
  if (ageRaw === "") {
    errors.age = "Age is required to book an appointment.";
  } else {
    const age = Number(ageRaw);
    if (!Number.isFinite(age) || !Number.isInteger(age) || age < 1 || age > 120) {
      errors.age = "Age must be a whole number between 1 and 120.";
    }
  }

  if (!values.gender) {
    errors.gender = "Gender is required to book an appointment.";
  } else if (!GENDER_OPTIONS.includes(values.gender)) {
    errors.gender = "Select a valid gender option.";
  }

  if (String(values.address || "").trim().length > 500) {
    errors.address = "Address must be 500 characters or fewer.";
  }

  if (values.bloodGroup && !BLOOD_GROUPS.includes(values.bloodGroup)) {
    errors.bloodGroup = "Select a valid blood group.";
  }

  const longFields = [
    ["allergies", "Known allergies"],
    ["medicalConditions", "Existing medical conditions"],
    ["currentMedications", "Current medications"],
    ["previousMedicalHistory", "Previous medical history"]
  ];
  longFields.forEach(([field, label]) => {
    if (String(values[field] || "").trim().length > 2000) {
      errors[field] = `${label} must be 2000 characters or fewer.`;
    }
  });

  const emergencyContact = String(values.emergencyContact || "").trim();
  if (emergencyContact && !isValidPhone(emergencyContact)) {
    errors.emergencyContact = "Enter a valid emergency contact number (7 to 15 digits).";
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

function InfoItem({ icon: Icon, label, value, fullWidth = false }) {
  const isEmpty = value === null || value === undefined || String(value).trim() === "";
  return (
    <div className={`pp-info-item ${fullWidth ? "pp-info-item-full" : ""}`}>
      <span className="pp-info-icon" aria-hidden="true">
        <Icon size={17} />
      </span>
      <div className="pp-info-copy">
        <span className="pp-info-label">{label}</span>
        <p className={`pp-info-value ${isEmpty ? "pp-empty" : ""}`}>
          {isEmpty ? "Not provided" : value}
        </p>
      </div>
    </div>
  );
}

function FormField({ id, label, required = false, error, hint, fullWidth = false, children }) {
  return (
    <div className={`pp-field ${fullWidth ? "pp-field-full" : ""}`}>
      <label htmlFor={id} className="pp-field-label">
        {label}
        {required && (
          <span className="pp-required" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {error ? (
        <span className="pp-field-error" id={`${id}-error`} role="alert">
          {error}
        </span>
      ) : hint ? (
        <span className="pp-field-hint">{hint}</span>
      ) : null}
    </div>
  );
}

export default function Profile() {
  const location = useLocation();
  const navigate = useNavigate();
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
      if (response.data?.success && response.data.patient) {
        setProfile(response.data.patient);
      } else {
        setLoadError(response.data?.message || "Unable to load patient profile.");
      }
    } catch (error) {
      setLoadError(
        error.response?.data?.message ||
          error.message ||
          "Unable to load patient profile. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user || user.role !== "patient") {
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

  const clearFieldError = (field) => {
    setFormErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setFormError("");
  };

  const updateField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "dateOfBirth") {
        const computedAge = calculateAge(value);
        if (computedAge !== null) next.age = String(computedAge);
      }
      // A manually entered age is authoritative. Clear any old DOB so the
      // save handler/backend cannot replace the entered age with a stale value.
      if (field === "age") next.dateOfBirth = "";
      return next;
    });
    clearFieldError(field);
    if (field === "dateOfBirth") clearFieldError("age");
    if (field === "age") clearFieldError("dateOfBirth");
  };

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

  useEffect(() => {
    if (!isEditing) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !saving) closeEdit();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEditing, saving]);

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
    if (saving || !form) return;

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

      const ageValue = form.dateOfBirth
        ? String(calculateAge(form.dateOfBirth) ?? String(form.age || "").trim())
        : String(form.age || "").trim();

      const payload = new FormData();
      payload.append("name", form.name.trim());
      payload.append("email", form.email.trim());
      payload.append("phone", form.phone.trim());
      payload.append("dateOfBirth", form.dateOfBirth);
      payload.append("age", ageValue);
      payload.append("gender", form.gender);
      payload.append("address", form.address.trim());
      payload.append("bloodGroup", form.bloodGroup);
      payload.append("allergies", form.allergies.trim());
      payload.append("medicalConditions", form.medicalConditions.trim());
      payload.append("currentMedications", form.currentMedications.trim());
      payload.append("previousMedicalHistory", form.previousMedicalHistory.trim());
      payload.append("emergencyContact", form.emergencyContact.trim());
      if (photoFile) {
        payload.append("profilePhoto", photoFile);
      }

      const response = await axios.put(PROFILE_API, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.data?.success || !response.data.patient) {
        throw new Error(response.data?.message || "Unable to update profile.");
      }

      const saved = response.data.patient;
      setProfile(saved);

      const updatedSessionUser = {
        ...(user || {}),
        id: user?.id || saved.id,
        _id: user?._id || saved._id,
        name: saved.name,
        email: saved.email,
        phone: saved.phone || "",
        age: saved.age,
        gender: saved.gender || "",
        profilePhoto: saved.profilePhoto || "",
        role: saved.role || user?.role || "patient",
        isVerified: user?.isVerified ?? true
      };
      updateAuthSession({ token, user: updatedSessionUser });

      setSuccessMessage(response.data.message || "Profile updated successfully.");
      closeEdit();
      if (location.state?.profileRequiredFor === "booking") {
        navigate(location.state.returnTo || "/book-appointment", {
          replace: true,
          state: { profileCompleted: true },
        });
      }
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

  if (!user || user.role !== "patient") {
    return (
      <div className="patient-profile-page">
        <div className="pp-state-card">
          <span className="pp-state-icon">
            <ShieldCheck size={26} />
          </span>
          <h2>Patient profile</h2>
          <p>Patient profile is available for patient accounts.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="patient-profile-page">
        <div className="pp-state-card">
          <Loader2 size={28} className="pp-spin" />
          <h2>Loading your profile</h2>
          <p>Fetching your personal and medical details from the database...</p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="patient-profile-page">
        <div className="pp-state-card pp-state-error" role="alert">
          <span className="pp-state-icon">
            <AlertCircle size={26} />
          </span>
          <h2>Unable to load profile</h2>
          <p>{loadError}</p>
          <button type="button" className="pp-btn pp-btn-primary" onClick={fetchProfile}>
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const hasPhoto = Boolean(profile.profilePhoto);
  const ageDisplay = formatAge(profile.age) || formatAge(calculateAge(profile.dateOfBirth));
  const modalPhoto = photoPreview || (profile.profilePhoto ? resolvePhotoUrl(profile.profilePhoto) : "");
  const todayString = getTodayString();
  const inputClass = (field) => `pp-input ${formErrors[field] ? "has-error" : ""}`;

  return (
    <div className="patient-profile-page">
      <div className="pp-header-section">
        <div>
          <p className="pp-header-eyebrow">PATIENT PROFILE</p>
          <h1>My Health Profile</h1>
          <p className="pp-header-subtitle">
            View and manage your personal and medical information securely.
          </p>
        </div>
      </div>

      {location.state?.profileRequiredFor === "booking" && (
        <div className="pp-alert pp-alert-info" role="status">
          <ShieldCheck size={18} aria-hidden="true" />
          <span>Complete your name, age, gender, phone number, and email to continue booking your appointment.</span>
          <button type="button" className="pp-alert-close" onClick={openEdit} aria-label="Edit required profile details">
            <Edit3 size={16} />
          </button>
        </div>
      )}

      <div className="pp-profile-card">
        <div className="pp-profile-main">
          <div className="pp-avatar">
            {hasPhoto ? (
              <img
                src={resolvePhotoUrl(profile.profilePhoto)}
                alt={`${profile.name} profile`}
                className="pp-avatar-img"
              />
            ) : (
              <div className="pp-avatar-fallback" aria-label="Patient initials">
                {getInitials(profile.name)}
              </div>
            )}
          </div>

          <div className="pp-profile-info">
            <div className="pp-title-row">
              <h2>{profile.name}</h2>
            </div>

            <div className="pp-profile-chips">
              <span className="pp-chip">
                <CalendarDays size={14} aria-hidden="true" />
                Age: {ageDisplay || "Not provided"}
              </span>
              <span className="pp-chip">
                <UserRound size={14} aria-hidden="true" />
                Gender: {profile.gender || "Not provided"}
              </span>
            </div>

            <div className="pp-contact-row">
              <a href={`mailto:${profile.email}`}>
                <Mail size={15} aria-hidden="true" />
                <span>{profile.email}</span>
              </a>
              {profile.phone ? (
                <a href={`tel:${profile.phone}`}>
                  <Phone size={15} aria-hidden="true" />
                  <span>{profile.phone}</span>
                </a>
              ) : (
                <span className="is-empty">
                  <Phone size={15} aria-hidden="true" />
                  <span>Not provided</span>
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="pp-profile-actions">
          <button type="button" className="pp-edit-btn" onClick={openEdit}>
            <Edit3 size={16} aria-hidden="true" />
            Edit Profile
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="pp-alert pp-alert-success" role="status">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>{successMessage}</span>
          <button
            type="button"
            className="pp-alert-close"
            onClick={() => setSuccessMessage("")}
            aria-label="Dismiss success message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div className="pp-content-grid">
        <section className="pp-card" aria-labelledby="pp-personal-heading">
          <div className="pp-card-header">
            <span className="pp-card-icon blue" aria-hidden="true">
              <UserRound size={20} />
            </span>
            <div>
              <h2 id="pp-personal-heading">Personal Information</h2>
              <p>Basic identity and contact details</p>
            </div>
          </div>

          <div className="pp-info-grid">
            <InfoItem icon={UserRound} label="Full Name" value={profile.name} />
            <InfoItem
              icon={CalendarDays}
              label="Date of Birth"
              value={profile.dateOfBirth ? formatDate(profile.dateOfBirth) : ""}
            />
            <InfoItem icon={CalendarDays} label="Age" value={ageDisplay} />
            <InfoItem icon={UserRound} label="Gender" value={profile.gender} />
            <InfoItem icon={Mail} label="Email Address" value={profile.email} />
            <InfoItem icon={Phone} label="Mobile Number" value={profile.phone} />
            <InfoItem icon={Droplet} label="Blood Group" value={profile.bloodGroup} />
            <InfoItem icon={MapPin} label="Address" value={profile.address} fullWidth />
          </div>
        </section>

        <section className="pp-card pp-card-medical" aria-labelledby="pp-medical-heading">
          <div className="pp-card-header">
            <span className="pp-card-icon teal" aria-hidden="true">
              <HeartPulse size={20} />
            </span>
            <div>
              <h2 id="pp-medical-heading">Medical Information</h2>
              <p>Health background and emergency details</p>
            </div>
          </div>

          <div className="pp-info-grid">
            <InfoItem icon={Droplet} label="Blood Group" value={profile.bloodGroup} />
            <InfoItem
              icon={PhoneCall}
              label="Emergency Contact Number"
              value={profile.emergencyContact}
            />
            <InfoItem
              icon={TriangleAlert}
              label="Known Allergies"
              value={profile.allergies}
              fullWidth
            />
            <InfoItem
              icon={Stethoscope}
              label="Existing Medical Conditions"
              value={profile.medicalConditions}
              fullWidth
            />
            <InfoItem
              icon={Pill}
              label="Current Medications"
              value={profile.currentMedications}
              fullWidth
            />
            <InfoItem
              icon={FileText}
              label="Previous Medical History"
              value={profile.previousMedicalHistory}
              fullWidth
            />
          </div>
        </section>
      </div>

      {isEditing && form && (
        <div
          className="pp-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) closeEdit();
          }}
        >
          <div
            className="pp-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pp-edit-title"
          >
            <div className="pp-modal-header">
              <div>
                <h2 id="pp-edit-title">Edit Patient Profile</h2>
                <p>Update your personal details, medical information, and profile photo.</p>
              </div>
              <button
                type="button"
                className="pp-modal-close"
                onClick={closeEdit}
                disabled={saving}
                aria-label="Close edit profile form"
              >
                <X size={18} />
              </button>
            </div>

            <form className="pp-edit-form" onSubmit={handleSubmit} noValidate>
              <div className="pp-modal-body">
                {formError && (
                  <div className="pp-form-alert" role="alert">
                    <AlertCircle size={18} aria-hidden="true" />
                    <span>{formError}</span>
                  </div>
                )}

                <section className="pp-form-section">
                  <div className="pp-form-section-header">
                    <span className="pp-form-section-icon blue" aria-hidden="true">
                      <Camera size={17} />
                    </span>
                    <div>
                      <h3>Profile Photo</h3>
                      <p>Upload a clear photo for your patient profile.</p>
                    </div>
                  </div>

                  <div className="pp-photo-editor">
                    <div className="pp-photo-preview">
                      {modalPhoto ? (
                        <img src={modalPhoto} alt="Profile preview" />
                      ) : (
                        <span aria-hidden="true">{getInitials(form.name || profile.name)}</span>
                      )}
                    </div>

                    <div className="pp-photo-controls">
                      <p>JPG, PNG or WEBP. Maximum file size 5MB.</p>
                      <div className="pp-photo-actions">
                        <label className="pp-upload-btn">
                          <Upload size={16} aria-hidden="true" />
                          {photoFile ? "Change Photo" : "Upload Photo"}
                          <input
                            ref={fileInputRef}
                            id="pp-profile-photo"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="pp-file-input"
                            onChange={handlePhotoChange}
                          />
                        </label>
                        {photoFile && (
                          <button
                            type="button"
                            className="pp-link-btn"
                            onClick={clearSelectedPhoto}
                          >
                            Remove selected
                          </button>
                        )}
                        <span className="pp-photo-name">
                          {photoFile
                            ? photoFile.name
                            : profile.profilePhoto
                              ? "Current photo"
                              : "No photo uploaded"}
                        </span>
                      </div>
                      {formErrors.profilePhoto && (
                        <span className="pp-field-error" role="alert">
                          {formErrors.profilePhoto}
                        </span>
                      )}
                    </div>
                  </div>
                </section>

                <section className="pp-form-section">
                  <div className="pp-form-section-header">
                    <span className="pp-form-section-icon blue" aria-hidden="true">
                      <UserRound size={17} />
                    </span>
                    <div>
                      <h3>Personal Information</h3>
                      <p>Your identity and contact details.</p>
                    </div>
                  </div>

                  <div className="pp-form-grid">
                    <FormField id="pp-name" label="Full Name" required error={formErrors.name}>
                      <input
                        id="pp-name"
                        type="text"
                        className={inputClass("name")}
                        value={form.name}
                        onChange={(event) => updateField("name", event.target.value)}
                        placeholder="Enter full name"
                        autoComplete="name"
                        aria-invalid={Boolean(formErrors.name)}
                        aria-describedby={formErrors.name ? "pp-name-error" : undefined}
                      />
                    </FormField>

                    <FormField id="pp-email" label="Email Address" required error={formErrors.email}>
                      <input
                        id="pp-email"
                        type="email"
                        className={inputClass("email")}
                        value={form.email}
                        onChange={(event) => updateField("email", event.target.value)}
                        placeholder="name@example.com"
                        autoComplete="email"
                        aria-invalid={Boolean(formErrors.email)}
                        aria-describedby={formErrors.email ? "pp-email-error" : undefined}
                      />
                    </FormField>

                    <FormField
                      id="pp-dob"
                      label="Date of Birth"
                      error={formErrors.dateOfBirth}
                    >
                      <DatePicker
                        id="pp-dob"
                        value={form.dateOfBirth}
                        onChange={(value) => updateField("dateOfBirth", value)}
                        max={todayString}
                        placeholder="DD/MM/YYYY"
                        ariaLabel="Date of Birth"
                        ariaInvalid={Boolean(formErrors.dateOfBirth)}
                        ariaDescribedBy={
                          formErrors.dateOfBirth ? "pp-dob-error" : undefined
                        }
                        triggerClassName={
                          formErrors.dateOfBirth ? "has-error" : ""
                        }
                      />
                    </FormField>

                    <FormField
                      id="pp-age"
                      label="Age"
                      error={formErrors.age}
                      hint="Auto-calculated when date of birth is set."
                    >
                      <input
                        id="pp-age"
                        type="number"
                        min="0"
                        max="125"
                        step="1"
                        className={inputClass("age")}
                        value={form.age}
                        onChange={(event) => updateField("age", event.target.value)}
                        placeholder="Enter age"
                        aria-invalid={Boolean(formErrors.age)}
                        aria-describedby={formErrors.age ? "pp-age-error" : undefined}
                      />
                    </FormField>

                    <FormField id="pp-gender" label="Gender" error={formErrors.gender}>
                      <select
                        id="pp-gender"
                        className={`${inputClass("gender")} pp-select`}
                        value={form.gender}
                        onChange={(event) => updateField("gender", event.target.value)}
                        aria-invalid={Boolean(formErrors.gender)}
                        aria-describedby={formErrors.gender ? "pp-gender-error" : undefined}
                      >
                        <option value="">Select gender</option>
                        {GENDER_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField id="pp-phone" label="Mobile Number" error={formErrors.phone}>
                      <input
                        id="pp-phone"
                        type="tel"
                        className={inputClass("phone")}
                        value={form.phone}
                        onChange={(event) => updateField("phone", event.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        autoComplete="tel"
                        aria-invalid={Boolean(formErrors.phone)}
                        aria-describedby={formErrors.phone ? "pp-phone-error" : undefined}
                      />
                    </FormField>

                    <FormField
                      id="pp-address"
                      label="Address"
                      error={formErrors.address}
                      fullWidth
                    >
                      <textarea
                        id="pp-address"
                        className={`${inputClass("address")} pp-textarea`}
                        rows={3}
                        maxLength={500}
                        value={form.address}
                        onChange={(event) => updateField("address", event.target.value)}
                        placeholder="Enter residential address"
                        autoComplete="street-address"
                        aria-invalid={Boolean(formErrors.address)}
                        aria-describedby={formErrors.address ? "pp-address-error" : undefined}
                      />
                    </FormField>
                  </div>
                </section>

                <section className="pp-form-section">
                  <div className="pp-form-section-header">
                    <span className="pp-form-section-icon teal" aria-hidden="true">
                      <HeartPulse size={17} />
                    </span>
                    <div>
                      <h3>Medical Information</h3>
                      <p>Health background, medications, and emergency contact.</p>
                    </div>
                  </div>

                  <div className="pp-form-grid">
                    <FormField
                      id="pp-blood-group"
                      label="Blood Group"
                      error={formErrors.bloodGroup}
                    >
                      <select
                        id="pp-blood-group"
                        className={`${inputClass("bloodGroup")} pp-select`}
                        value={form.bloodGroup}
                        onChange={(event) => updateField("bloodGroup", event.target.value)}
                        aria-invalid={Boolean(formErrors.bloodGroup)}
                        aria-describedby={
                          formErrors.bloodGroup ? "pp-blood-group-error" : undefined
                        }
                      >
                        <option value="">Select blood group</option>
                        {BLOOD_GROUPS.map((group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ))}
                      </select>
                    </FormField>

                    <FormField
                      id="pp-emergency-contact"
                      label="Emergency Contact Number"
                      error={formErrors.emergencyContact}
                    >
                      <input
                        id="pp-emergency-contact"
                        type="tel"
                        className={inputClass("emergencyContact")}
                        value={form.emergencyContact}
                        onChange={(event) => updateField("emergencyContact", event.target.value)}
                        placeholder="e.g. +91 98765 43210"
                        aria-invalid={Boolean(formErrors.emergencyContact)}
                        aria-describedby={
                          formErrors.emergencyContact
                            ? "pp-emergency-contact-error"
                            : undefined
                        }
                      />
                    </FormField>

                    <FormField
                      id="pp-allergies"
                      label="Known Allergies"
                      error={formErrors.allergies}
                    >
                      <textarea
                        id="pp-allergies"
                        className={`${inputClass("allergies")} pp-textarea`}
                        rows={3}
                        maxLength={2000}
                        value={form.allergies}
                        onChange={(event) => updateField("allergies", event.target.value)}
                        placeholder="e.g. Penicillin, peanuts, dust"
                        aria-invalid={Boolean(formErrors.allergies)}
                        aria-describedby={formErrors.allergies ? "pp-allergies-error" : undefined}
                      />
                    </FormField>

                    <FormField
                      id="pp-medical-conditions"
                      label="Existing Medical Conditions"
                      error={formErrors.medicalConditions}
                    >
                      <textarea
                        id="pp-medical-conditions"
                        className={`${inputClass("medicalConditions")} pp-textarea`}
                        rows={3}
                        maxLength={2000}
                        value={form.medicalConditions}
                        onChange={(event) => updateField("medicalConditions", event.target.value)}
                        placeholder="e.g. Diabetes, hypertension, asthma"
                        aria-invalid={Boolean(formErrors.medicalConditions)}
                        aria-describedby={
                          formErrors.medicalConditions ? "pp-medical-conditions-error" : undefined
                        }
                      />
                    </FormField>

                    <FormField
                      id="pp-current-medications"
                      label="Current Medications"
                      error={formErrors.currentMedications}
                    >
                      <textarea
                        id="pp-current-medications"
                        className={`${inputClass("currentMedications")} pp-textarea`}
                        rows={3}
                        maxLength={2000}
                        value={form.currentMedications}
                        onChange={(event) => updateField("currentMedications", event.target.value)}
                        placeholder="e.g. Metformin 500mg twice daily"
                        aria-invalid={Boolean(formErrors.currentMedications)}
                        aria-describedby={
                          formErrors.currentMedications
                            ? "pp-current-medications-error"
                            : undefined
                        }
                      />
                    </FormField>

                    <FormField
                      id="pp-previous-history"
                      label="Previous Medical History"
                      error={formErrors.previousMedicalHistory}
                    >
                      <textarea
                        id="pp-previous-history"
                        className={`${inputClass("previousMedicalHistory")} pp-textarea`}
                        rows={3}
                        maxLength={2000}
                        value={form.previousMedicalHistory}
                        onChange={(event) =>
                          updateField("previousMedicalHistory", event.target.value)
                        }
                        placeholder="e.g. Past surgeries, hospitalizations, illnesses"
                        aria-invalid={Boolean(formErrors.previousMedicalHistory)}
                        aria-describedby={
                          formErrors.previousMedicalHistory
                            ? "pp-previous-history-error"
                            : undefined
                        }
                      />
                    </FormField>
                  </div>
                </section>
              </div>

              <div className="pp-modal-footer">
                <button
                  type="button"
                  className="pp-btn pp-btn-secondary"
                  onClick={closeEdit}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="pp-btn pp-btn-primary" disabled={saving}>
                  {saving ? (
                    <Loader2 size={16} className="pp-spin" aria-hidden="true" />
                  ) : (
                    <Save size={16} aria-hidden="true" />
                  )}
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
