import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Eye,
  GraduationCap,
  Home,
  IndianRupee,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Star,
  Stethoscope,
  X
} from "lucide-react";
import "../styles/patientPages.css";
import "../styles/BrowseDoctors.css";

const API_ORIGIN = "http://localhost:5000";
const DOCTORS_URL = `${API_ORIGIN}/api/appointments/doctors`;

const SHORT_DAY = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun"
};

const ALL_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];
const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

const resolvePhotoUrl = (value) => {
  if (!value) return "";
  if (/^https?:\/\//i.test(value) || value.startsWith("data:")) return value;
  return `${API_ORIGIN}${value.startsWith("/") ? "" : "/"}${value}`;
};

const getInitials = (name) => {
  const cleaned = (name || "").replace(/^dr\.?\s+/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const getQualificationsText = (qualifications) => {
  if (Array.isArray(qualifications)) {
    return qualifications.filter(Boolean).join(", ");
  }
  if (typeof qualifications === "string") return qualifications.trim();
  return "";
};

const formatTime = (value) => {
  if (!value || typeof value !== "string") return "";
  const [hoursRaw, minutesRaw] = value.split(":");
  const hours = Number(hoursRaw);
  if (Number.isNaN(hours)) return value;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const minutes = (minutesRaw || "00").padStart(2, "0");
  return `${hour12}:${minutes} ${suffix}`;
};

const formatWorkingDays = (workingDays) => {
  if (!Array.isArray(workingDays)) return "";
  const days = workingDays.filter((day) => SHORT_DAY[day]);
  if (days.length === 0) return "";
  if (
    days.length === WEEK_DAYS.length &&
    WEEK_DAYS.every((day) => days.includes(day))
  ) {
    return "Mon – Fri";
  }
  if (days.length === ALL_DAYS.length) return "Every day";
  const ordered = ALL_DAYS.filter((day) => days.includes(day));
  return ordered.map((day) => SHORT_DAY[day]).join(", ");
};

const getScheduleText = (doctor) => {
  const days = formatWorkingDays(doctor.workingDays);
  if (days) return days;

  const from = formatTime(doctor.availableFrom);
  const to = formatTime(doctor.availableTo);
  if (from && to) return `${from} – ${to}`;
  return "";
};

const getScheduleHours = (doctor) => {
  if (formatWorkingDays(doctor.workingDays)) {
    const from = formatTime(doctor.availableFrom);
    const to = formatTime(doctor.availableTo);
    if (from && to) return `${from} – ${to}`;
  }
  return "";
};

const formatFee = (fee) => {
  const numeric = Number(fee);
  if (!Number.isFinite(numeric) || numeric <= 0) return "";
  return `₹${numeric.toLocaleString("en-IN")}`;
};

const getServiceLabel = (service) => {
  if (service === "phone") return { label: "Phone Consult", icon: Phone };
  if (service === "clinic") return { label: "Clinic Visit", icon: Building2 };
  if (service === "home-visit") return { label: "Home Visit", icon: Home };
  return null;
};

function DoctorAvatar({ doctor }) {
  const [failed, setFailed] = useState(false);
  const photoUrl = resolvePhotoUrl(doctor.profilePhoto);

  useEffect(() => {
    setFailed(false);
  }, [photoUrl]);

  if (!photoUrl || failed) {
    return (
      <span className="bd-avatar-fallback" aria-hidden="true">
        {getInitials(doctor.name)}
      </span>
    );
  }

  return (
    <img
      src={photoUrl}
      alt={`${doctor.name || "Doctor"} profile photo`}
      onError={() => setFailed(true)}
    />
  );
}

export default function BrowseDoctors() {
  const navigate = useNavigate();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");

  const fetchDoctors = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await axios.get(DOCTORS_URL, {
        params: { availability: "all" }
      });
      if (response.data?.success) {
        setDoctors(response.data.doctors || []);
      } else {
        throw new Error("Unable to load doctors. Please try again.");
      }
    } catch (err) {
      console.error("Error fetching doctors:", err);
      setError(
        err.response?.data?.message ||
          "Failed to load doctors. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDoctors();
  }, []);

  const specialties = useMemo(() => {
    const unique = new Set();
    doctors.forEach((doctor) => {
      const value = (doctor.specialization || "").trim();
      if (value) unique.add(value);
    });
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [doctors]);

  const availableCount = useMemo(
    () => doctors.filter((doctor) => doctor.isAvailable !== false).length,
    [doctors]
  );

  const filteredDoctors = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return doctors.filter((doctor) => {
      const name = (doctor.name || "").toLowerCase();
      const specialization = (doctor.specialization || "").toLowerCase();

      const matchesSearch =
        !query || name.includes(query) || specialization.includes(query);

      const matchesSpecialty =
        specialtyFilter === "all" || doctor.specialization === specialtyFilter;

      const isAvailable = doctor.isAvailable !== false;
      const matchesAvailability =
        availabilityFilter === "all" ||
        (availabilityFilter === "available" && isAvailable) ||
        (availabilityFilter === "unavailable" && !isAvailable);

      return matchesSearch && matchesSpecialty && matchesAvailability;
    });
  }, [doctors, searchTerm, specialtyFilter, availabilityFilter]);

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    specialtyFilter !== "all" ||
    availabilityFilter !== "all";

  const clearFilters = () => {
    setSearchTerm("");
    setSpecialtyFilter("all");
    setAvailabilityFilter("all");
  };

  const openProfile = (doctorId) => {
    navigate(`/doctor/${doctorId}`);
  };

  const openBooking = (doctorId) => {
    navigate(`/doctor/${doctorId}?book=true`);
  };

  const showDirectory = !loading && !(error && doctors.length === 0);

  return (
    <div className="mm-patient-page browse-doctors-page">
      <header className="mm-page-header">
        <div className="mm-page-header-copy">
          <p className="mm-eyebrow">CARE TEAM</p>
          <h1 className="mm-page-title">Browse Doctors</h1>
          <p className="mm-page-subtitle">
            Find qualified healthcare professionals, review their profiles, and
            book an appointment that suits your schedule.
          </p>
        </div>

        <span className="mm-page-badge">
          <Stethoscope size={15} aria-hidden="true" />
          {loading
            ? "Loading directory"
            : `${availableCount} available now`}
        </span>
      </header>

      {error && doctors.length > 0 && (
        <div className="mm-alert mm-alert-error" role="alert">
          <AlertCircle size={16} aria-hidden="true" />
          <p>{error}</p>
          <button
            type="button"
            className="mm-btn mm-btn-secondary mm-btn-sm bd-retry-btn"
            onClick={fetchDoctors}
          >
            Retry
          </button>
        </div>
      )}

      <section className="mm-card bd-filter-panel" aria-label="Doctor filters">
        <div className="bd-filters-grid">
          <div className="bd-control">
            <label className="mm-label" htmlFor="bd-search">
              Search doctors
            </label>
            <div className="bd-input-wrap">
              <Search size={16} className="bd-input-icon" aria-hidden="true" />
              <input
                id="bd-search"
                type="search"
                placeholder="Search by doctor name or specialization..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
          </div>

          <div className="bd-control">
            <label className="mm-label" htmlFor="bd-specialty">
              Specialization
            </label>
            <select
              id="bd-specialty"
              value={specialtyFilter}
              onChange={(event) => setSpecialtyFilter(event.target.value)}
            >
              <option value="all">All Specializations</option>
              {specialties.map((specialty) => (
                <option key={specialty} value={specialty}>
                  {specialty}
                </option>
              ))}
            </select>
          </div>

          <div className="bd-control">
            <label className="mm-label" htmlFor="bd-availability">
              Availability
            </label>
            <select
              id="bd-availability"
              value={availabilityFilter}
              onChange={(event) => setAvailabilityFilter(event.target.value)}
            >
              <option value="all">All Doctors</option>
              <option value="available">Available Now</option>
              <option value="unavailable">Currently Unavailable</option>
            </select>
          </div>

          <div className="bd-filter-actions">
            <button
              type="button"
              className="mm-btn mm-btn-secondary"
              onClick={clearFilters}
              disabled={!hasActiveFilters}
            >
              <X size={15} aria-hidden="true" />
              Clear Filters
            </button>
          </div>
        </div>
      </section>

      {loading ? (
        <section className="mm-card bd-state-card">
          <div className="mm-loading-state">
            <Loader2 size={26} className="mm-spin" aria-hidden="true" />
            <p>Loading doctors...</p>
          </div>
        </section>
      ) : error && doctors.length === 0 ? (
        <section className="mm-card bd-state-card">
          <div className="mm-empty">
            <span className="mm-empty-icon bd-error-icon" aria-hidden="true">
              <AlertCircle size={26} />
            </span>
            <h3>Unable to load doctors</h3>
            <p>{error}</p>
            <button
              type="button"
              className="mm-btn mm-btn-primary"
              onClick={fetchDoctors}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Try Again
            </button>
          </div>
        </section>
      ) : (
        <>
          {showDirectory && doctors.length > 0 && (
            <div className="bd-results-head">
              <div>
                <h2>Available Doctors</h2>
                <p>
                  Showing {filteredDoctors.length} of {doctors.length}{" "}
                  {doctors.length === 1 ? "doctor" : "doctors"}
                  {specialtyFilter !== "all" ? ` in ${specialtyFilter}` : ""}
                </p>
              </div>
              <button
                type="button"
                className="mm-btn mm-btn-secondary mm-btn-sm"
                onClick={fetchDoctors}
              >
                <RefreshCw size={14} aria-hidden="true" />
                Refresh
              </button>
            </div>
          )}

          {showDirectory && filteredDoctors.length > 0 ? (
            <div className="bd-doctors-grid">
              {filteredDoctors.map((doctor) => {
                const isAvailable = doctor.isAvailable !== false;
                const qualificationsText = getQualificationsText(
                  doctor.qualifications
                );
                const hasExperience =
                  doctor.experience !== null &&
                  doctor.experience !== undefined &&
                  doctor.experience !== "" &&
                  Number(doctor.experience) > 0;
                const feeText = formatFee(doctor.consultationFee);
                const ratingValue = Number(doctor.rating);
                const hasRating = Number.isFinite(ratingValue) && ratingValue > 0;
                const scheduleDays = getScheduleText(doctor);
                const scheduleHours = getScheduleHours(doctor);
                const services = Array.isArray(doctor.availableServices)
                  ? doctor.availableServices
                  : [];

                return (
                  <article
                    key={doctor._id}
                    className={`mm-card bd-doctor-card ${
                      isAvailable ? "" : "is-unavailable"
                    }`}
                  >
                    <div className="bd-card-head">
                      <div className="bd-avatar">
                        <DoctorAvatar doctor={doctor} />
                      </div>

                      <div className="bd-card-identity">
                        <div className="bd-name-row">
                          <h3>{doctor.name || "Doctor"}</h3>
                          <span
                            className={`mm-badge ${
                              isAvailable
                                ? "mm-badge-green"
                                : "mm-badge-slate"
                            }`}
                          >
                            {isAvailable ? "Available" : "Unavailable"}
                          </span>
                        </div>
                        <p className="bd-specialization">
                          {doctor.specialization || "General Physician"}
                        </p>
                        {hasRating && (
                          <span className="bd-rating">
                            <Star
                              size={13}
                              fill="currentColor"
                              aria-hidden="true"
                            />
                            {ratingValue.toFixed(1)} / 5.0
                          </span>
                        )}
                      </div>
                    </div>

                    <ul className="bd-info-list">
                      <li>
                        <GraduationCap size={15} aria-hidden="true" />
                        <span>
                          <strong>Qualifications:</strong>{" "}
                          {qualificationsText || "Not listed"}
                        </span>
                      </li>
                      <li>
                        <Briefcase size={15} aria-hidden="true" />
                        <span>
                          <strong>Experience:</strong>{" "}
                          {hasExperience
                            ? `${doctor.experience} ${
                                Number(doctor.experience) === 1
                                  ? "year"
                                  : "years"
                              }`
                            : "Not listed"}
                        </span>
                      </li>
                      <li>
                        <IndianRupee size={15} aria-hidden="true" />
                        <span>
                          <strong>Consultation Fee:</strong>{" "}
                          {feeText || "Not listed"}
                        </span>
                      </li>
                      {doctor.hospitalName && (
                        <li>
                          <Building2 size={15} aria-hidden="true" />
                          <span>{doctor.hospitalName}</span>
                        </li>
                      )}
                      {doctor.clinicAddress && (
                        <li>
                          <MapPin size={15} aria-hidden="true" />
                          <span>{doctor.clinicAddress}</span>
                        </li>
                      )}
                      <li>
                        <Clock size={15} aria-hidden="true" />
                        <span>
                          <strong>Availability:</strong>{" "}
                          {isAvailable
                            ? scheduleDays || "Accepting appointments"
                            : "Not accepting appointments"}
                          {isAvailable && scheduleHours
                            ? ` · ${scheduleHours}`
                            : ""}
                        </span>
                      </li>
                    </ul>

                    {doctor.bio && (
                      <p className="bd-bio-preview">{doctor.bio}</p>
                    )}

                    {services.length > 0 && (
                      <div className="bd-services">
                        {services.map((service) => {
                          const meta = getServiceLabel(service);
                          if (!meta) return null;
                          const ServiceIcon = meta.icon;
                          return (
                            <span key={service} className="bd-service-tag">
                              <ServiceIcon size={12} aria-hidden="true" />
                              {meta.label}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    <div className="bd-card-actions">
                      <button
                        type="button"
                        className="mm-btn mm-btn-secondary"
                        onClick={() => openProfile(doctor._id)}
                      >
                        <Eye size={15} aria-hidden="true" />
                        View Profile
                      </button>
                      <button
                        type="button"
                        className="mm-btn mm-btn-primary"
                        onClick={() => openBooking(doctor._id)}
                        disabled={!isAvailable}
                        title={
                          isAvailable
                            ? "Book an appointment"
                            : "This doctor is currently unavailable"
                        }
                      >
                        <Calendar size={15} aria-hidden="true" />
                        Book Appointment
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <section className="mm-card bd-state-card">
              <div className="mm-empty">
                <span className="mm-empty-icon" aria-hidden="true">
                  <Stethoscope size={26} />
                </span>
                <h3>
                  {doctors.length === 0
                    ? "No doctors available yet"
                    : "No doctors match your filters"}
                </h3>
                <p>
                  {doctors.length === 0
                    ? "Doctor profiles will appear here once they are added to the directory."
                    : "Try adjusting your search, specialization, or availability filters."}
                </p>
                {hasActiveFilters && doctors.length > 0 && (
                  <button
                    type="button"
                    className="mm-btn mm-btn-primary"
                    onClick={clearFilters}
                  >
                    <X size={15} aria-hidden="true" />
                    Clear Filters
                  </button>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
