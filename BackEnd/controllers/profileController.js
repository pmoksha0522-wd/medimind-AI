import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";

const WEEK_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];
const DEFAULT_WORKING_DAYS = WEEK_DAYS.slice(0, 5);
const GENDER_MAP = {
  male: "Male",
  female: "Female",
  other: "Other",
  "prefer not to say": "Prefer not to say",
  "": ""
};
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHOTO_MARKER = "/uploads/doctor-profiles/";

const hasField = (body, field) => Object.prototype.hasOwnProperty.call(body || {}, field);

const parseList = (value) => {
  if (Array.isArray(value)) {
    return value.flatMap((item) => parseList(item));
  }
  if (typeof value !== "string") return [];
  const trimmed = value.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parseList(parsed);
    } catch {
      // Fall back to comma-separated parsing.
    }
  }
  return trimmed.split(",");
};

const cleanStringList = (value) => {
  const seen = new Set();
  const result = [];
  for (const rawItem of parseList(value)) {
    const item = typeof rawItem === "string" ? rawItem.trim() : String(rawItem ?? "").trim();
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }
  return result;
};

const parseNumber = (value) => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
};

const parseBoolean = (value) => {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (value === 1) return true;
    if (value === 0) return false;
    return null;
  }
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "on", "yes"].includes(normalized)) return true;
    if (["false", "0", "off", "no"].includes(normalized)) return false;
  }
  return null;
};

const normalizeTime = (value) => {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

const canonicalGender = (value) => {
  if (typeof value !== "string") return null;
  const key = value.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(GENDER_MAP, key) ? GENDER_MAP[key] : null;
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
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
  return value <= today;
};

const isValidPhone = (value) => {
  if (value.length > 30) return false;
  if (!/^[+\d][\d\s\-()]{5,24}$/.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
};

const canonicalDay = (value) =>
  WEEK_DAYS.find((day) => day.toLowerCase() === String(value ?? "").trim().toLowerCase()) || null;

const serializeDoctor = (doctor) => {
  const workingDays =
    Array.isArray(doctor.workingDays) && doctor.workingDays.length > 0
      ? WEEK_DAYS.filter((day) => doctor.workingDays.includes(day))
      : DEFAULT_WORKING_DAYS;

  return {
    _id: doctor._id,
    id: doctor._id.toString(),
    role: doctor.role,
    name: doctor.name || "",
    email: doctor.email || "",
    phone: doctor.phone || "",
    gender: canonicalGender(doctor.gender) || doctor.gender || "",
    dateOfBirth: doctor.dateOfBirth || "",
    address: doctor.address || "",
    registrationNumber: doctor.registrationNumber || "",
    specialization: doctor.specialization || "",
    qualifications: Array.isArray(doctor.qualifications) ? doctor.qualifications : [],
    experience: doctor.experience ?? null,
    hospitalName: doctor.hospitalName || "",
    consultationFee: doctor.consultationFee ?? 0,
    languages: Array.isArray(doctor.languages) ? doctor.languages : [],
    bio: doctor.bio || "",
    profilePhoto: doctor.profilePhoto || "",
    isAvailable: doctor.isAvailable !== false,
    workingDays: workingDays.length > 0 ? workingDays : DEFAULT_WORKING_DAYS,
    availableFrom: doctor.availableFrom || "09:00",
    availableTo: doctor.availableTo || "17:00",
    morningSessionEnabled: doctor.morningSessionEnabled !== false,
    morningStart: doctor.morningStart || "09:00",
    morningEnd: doctor.morningEnd || "12:00",
    eveningSessionEnabled: doctor.eveningSessionEnabled !== false,
    eveningStart: doctor.eveningStart || "16:00",
    eveningEnd: doctor.eveningEnd || "20:00",
    consultationDuration: doctor.consultationDuration ?? 30,
    serviceSlotSchedules: Array.isArray(doctor.serviceSlotSchedules) ? doctor.serviceSlotSchedules : [],
    createdAt: doctor.createdAt,
    updatedAt: doctor.updatedAt
  };
};

const removeUploadedFile = (file) => {
  if (!file?.path) return;
  try {
    fs.unlinkSync(file.path);
  } catch {
    // Ignore cleanup failures for already-removed temp files.
  }
};

const removeLocalProfilePhoto = (photoUrl) => {
  if (!photoUrl || typeof photoUrl !== "string") return;
  try {
    const markerIndex = photoUrl.indexOf(PHOTO_MARKER);
    if (markerIndex === -1) return;
    const rawFilename = photoUrl.slice(markerIndex + PHOTO_MARKER.length).split("?")[0];
    const filename = path.basename(rawFilename);
    if (!filename) return;
    const filePath = path.join(process.cwd(), "uploads", "doctor-profiles", filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // Old photo cleanup is best-effort and should not fail the profile update.
  }
};

const getDoctorFromRequest = async (req, res) => {
  const userId = req.user?.id || req.user?._id || req.user?.userId || req.user?.sub;
  const doctorRole = { $regex: /^doctor$/i };
  let doctor = mongoose.Types.ObjectId.isValid(userId)
    ? await User.findOne({ _id: userId, role: doctorRole })
    : null;
  // A signed token may outlive a local database reseed and retain an old ID.
  // Email is also signed into newly issued tokens, so use it only as a safe
  // fallback to find the same authenticated doctor account.
  const email = String(req.user?.email || "").trim().toLowerCase();
  if (!doctor && email) {
    const escapedEmail = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    doctor = await User.findOne({ email: { $regex: new RegExp(`^${escapedEmail}$`, "i") }, role: doctorRole });
  }
  if (!doctor) {
    res.status(401).json({ success: false, message: "This login is not linked to a doctor profile. Please sign in again with your doctor account." });
    return null;
  }
  return doctor;
};

export const getDoctorProfile = async (req, res) => {
  try {
    const doctor = await getDoctorFromRequest(req, res);
    if (!doctor) return;

    return res.status(200).json({
      success: true,
      doctor: serializeDoctor(doctor)
    });
  } catch (error) {
    console.error("Get doctor profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load doctor profile. Please try again."
    });
  }
};

export const updateDoctorServiceSlots = async (req, res) => {
  try {
    const doctor = await getDoctorFromRequest(req, res);
    if (!doctor) return;
    const allowedTypes = ["video", "phone", "clinic", "home-visit", "in-person"];
    const consultationType = String(req.body?.consultationType || "");
    const slots = req.body?.slots;
    if (!allowedTypes.includes(consultationType) || !Array.isArray(slots)) {
      return res.status(400).json({ success: false, message: "Invalid service slot schedule" });
    }
    const normalized = slots.map((slot) => ({
      consultationType,
      dayOfWeek: new Date(`${slot.date}T00:00:00`).getDay(),
      startTime: String(slot.startTime || ""),
      endTime: String(slot.endTime || ""),
      isConfigured: true,
      isBlocked: false
    }));
    if (normalized.some((slot, index) => !/^\d{4}-\d{2}-\d{2}$/.test(String(slots[index]?.date || "")) || (slot.startTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.startTime)) || (slot.endTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.endTime)) || (slot.startTime && slot.endTime && slot.startTime >= slot.endTime))) {
      return res.status(400).json({ success: false, message: "Schedule contains invalid dates or times" });
    }
    const dayOfWeeks = new Set(normalized.map((slot) => slot.dayOfWeek));
    for (const dayOfWeek of dayOfWeeks) {
      const daySlots = normalized.filter((slot) => slot.dayOfWeek === dayOfWeek && slot.startTime && slot.endTime).sort((a, b) => a.startTime.localeCompare(b.startTime));
      if (daySlots.some((slot, index) => index > 0 && daySlots[index - 1].endTime > slot.startTime)) {
        return res.status(400).json({ success: false, message: "Available time blocks cannot overlap" });
      }
    }
    const futureAppointments = await Appointment.find({
      doctor: doctor._id,
      status: { $in: ["pending", "confirmed"] },
      appointmentDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      consultationType: { $in: consultationType === "clinic" || consultationType === "in-person" ? ["clinic", "in-person"] : [consultationType] }
    }).select("appointmentDate appointmentTime consultationType");
    for (const appointment of futureAppointments) {
      const dayOfWeek = new Date(appointment.appointmentDate).getDay();
      if (!dayOfWeeks.has(dayOfWeek)) continue;
      const daySlots = normalized.filter((slot) => slot.dayOfWeek === dayOfWeek);
      const [appointmentHours, appointmentMinutes] = String(appointment.appointmentTime || "").split(":").map(Number);
      const appointmentMinute = appointmentHours * 60 + appointmentMinutes;
      const duration = Number(doctor.consultationDuration) || 30;
      const stillCovered = daySlots.some((slot) => {
        if (!slot.startTime || !slot.endTime) return false;
        const [startHours, startMinutes] = slot.startTime.split(":").map(Number);
        const [endHours, endMinutes] = slot.endTime.split(":").map(Number);
        return appointmentMinute >= startHours * 60 + startMinutes && appointmentMinute + duration <= endHours * 60 + endMinutes;
      });
      if (!stillCovered) {
        return res.status(409).json({ success: false, message: "Availability cannot remove a time with a booked patient appointment" });
      }
    }
    const nextSchedules = [
      ...(doctor.serviceSlotSchedules || []).filter((slot) => slot.consultationType !== consultationType || !dayOfWeeks.has(slot.dayOfWeek)),
      ...normalized
    ];
    doctor.serviceSlotSchedules = nextSchedules;
    await doctor.save({ validateBeforeSave: true });

    // Read the value back from MongoDB so the UI only reports success after
    // the schedule is durably stored, rather than echoing the request payload.
    const savedDoctor = await User.findById(doctor._id).select("serviceSlotSchedules").lean();
    if (!savedDoctor) return res.status(404).json({ success: false, message: "Doctor profile not found while verifying saved availability" });
    const savedSlots = Array.isArray(savedDoctor.serviceSlotSchedules) ? savedDoctor.serviceSlotSchedules : [];
    const actualSlots = JSON.stringify(savedSlots
      .filter((slot) => slot.consultationType === consultationType && dayOfWeeks.has(slot.dayOfWeek))
      .map((slot) => ({
        consultationType: slot.consultationType,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime
      })));
    const expectedForService = JSON.stringify(normalized.map((slot) => ({
      consultationType: slot.consultationType,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime
    })));
    if (actualSlots !== expectedForService) {
      return res.status(500).json({ success: false, message: "Availability could not be verified after saving. Please try again." });
    }
    return res.status(200).json({ success: true, slots: savedSlots });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || "Unable to save service slots" });
  }
};

export const updateDoctorProfile = async (req, res) => {
  let savedNewPhoto = false;
  try {
    const doctor = await getDoctorFromRequest(req, res);
    if (!doctor) {
      removeUploadedFile(req.file);
      return;
    }

    const body = req.body || {};
    const errors = {};
    const candidate = {
      name: doctor.name || "",
      email: (doctor.email || "").toLowerCase(),
      phone: doctor.phone || "",
      gender: canonicalGender(doctor.gender) || doctor.gender || "",
      dateOfBirth: doctor.dateOfBirth || "",
      address: doctor.address || "",
      registrationNumber: doctor.registrationNumber || "",
      specialization: doctor.specialization || "",
      qualifications: Array.isArray(doctor.qualifications) ? doctor.qualifications : [],
      experience: doctor.experience ?? null,
      hospitalName: doctor.hospitalName || "",
      consultationFee: doctor.consultationFee ?? 0,
      languages: Array.isArray(doctor.languages) ? doctor.languages : [],
      bio: doctor.bio || "",
      isAvailable: doctor.isAvailable !== false,
      workingDays:
        Array.isArray(doctor.workingDays) && doctor.workingDays.length > 0
          ? doctor.workingDays
          : DEFAULT_WORKING_DAYS,
      availableFrom: doctor.availableFrom || "09:00",
      availableTo: doctor.availableTo || "17:00",
      morningSessionEnabled: doctor.morningSessionEnabled !== false,
      morningStart: doctor.morningStart || "09:00",
      morningEnd: doctor.morningEnd || "12:00",
      eveningSessionEnabled: doctor.eveningSessionEnabled !== false,
      eveningStart: doctor.eveningStart || "16:00",
      eveningEnd: doctor.eveningEnd || "20:00",
      consultationDuration: doctor.consultationDuration ?? 30
    };

    if (hasField(body, "name")) {
      const name = typeof body.name === "string" ? body.name.trim() : "";
      if (name.length < 2 || name.length > 120) {
        errors.name = "Full name must be between 2 and 120 characters.";
      } else {
        candidate.name = name;
      }
    }

    if (hasField(body, "email")) {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!EMAIL_REGEX.test(email)) {
        errors.email = "Enter a valid email address.";
      } else {
        candidate.email = email;
      }
    }

    if (hasField(body, "phone")) {
      const phone = typeof body.phone === "string" ? body.phone.trim() : "";
      if (phone && !isValidPhone(phone)) {
        errors.phone = "Enter a valid mobile number (7 to 15 digits).";
      } else {
        candidate.phone = phone;
      }
    }

    if (hasField(body, "gender")) {
      const gender = canonicalGender(body.gender);
      if (gender === null) {
        errors.gender = "Select a valid gender option.";
      } else {
        candidate.gender = gender;
      }
    }

    if (hasField(body, "dateOfBirth")) {
      const dob = typeof body.dateOfBirth === "string" ? body.dateOfBirth.trim() : "";
      if (dob && !isValidDateOfBirth(dob)) {
        errors.dateOfBirth = "Enter a valid date of birth that is not in the future.";
      } else {
        candidate.dateOfBirth = dob;
      }
    }

    if (hasField(body, "address")) {
      const address = typeof body.address === "string" ? body.address.trim() : "";
      if (address.length > 500) {
        errors.address = "Address must be 500 characters or fewer.";
      } else {
        candidate.address = address;
      }
    }

    if (hasField(body, "registrationNumber")) {
      const registrationNumber =
        typeof body.registrationNumber === "string" ? body.registrationNumber.trim() : "";
      if (registrationNumber.length > 60) {
        errors.registrationNumber = "Registration number must be 60 characters or fewer.";
      } else {
        candidate.registrationNumber = registrationNumber;
      }
    }

    if (hasField(body, "specialization")) {
      const specialization =
        typeof body.specialization === "string" ? body.specialization.trim() : "";
      if (!specialization) {
        errors.specialization = "Medical specialization is required.";
      } else if (specialization.length > 120) {
        errors.specialization = "Specialization must be 120 characters or fewer.";
      } else {
        candidate.specialization = specialization;
      }
    }

    if (hasField(body, "qualifications")) {
      const qualifications = cleanStringList(body.qualifications);
      if (qualifications.length === 0) {
        errors.qualifications = "Add at least one medical degree or qualification.";
      } else if (qualifications.length > 20) {
        errors.qualifications = "Add no more than 20 qualifications.";
      } else if (qualifications.some((item) => item.length > 120)) {
        errors.qualifications = "Each qualification must be 120 characters or fewer.";
      } else {
        candidate.qualifications = qualifications;
      }
    }

    if (hasField(body, "experience")) {
      const experience = parseNumber(body.experience);
      if (!Number.isFinite(experience) || experience < 0 || experience > 70) {
        errors.experience = "Years of experience must be between 0 and 70.";
      } else {
        candidate.experience = experience;
      }
    }

    if (hasField(body, "hospitalName")) {
      const hospitalName = typeof body.hospitalName === "string" ? body.hospitalName.trim() : "";
      if (hospitalName.length > 150) {
        errors.hospitalName = "Hospital or clinic name must be 150 characters or fewer.";
      } else {
        candidate.hospitalName = hospitalName;
      }
    }

    if (hasField(body, "consultationFee")) {
      const consultationFee = parseNumber(body.consultationFee);
      if (!Number.isFinite(consultationFee) || consultationFee < 0 || consultationFee > 1000000) {
        errors.consultationFee = "Consultation fee must be between 0 and 10,00,000.";
      } else {
        candidate.consultationFee = consultationFee;
      }
    }

    if (hasField(body, "languages")) {
      const languages = cleanStringList(body.languages);
      if (languages.length > 20) {
        errors.languages = "Add no more than 20 languages.";
      } else if (languages.some((item) => item.length > 50)) {
        errors.languages = "Each language must be 50 characters or fewer.";
      } else {
        candidate.languages = languages;
      }
    }

    if (hasField(body, "bio")) {
      const bio = typeof body.bio === "string" ? body.bio.trim() : "";
      if (bio.length > 2000) {
        errors.bio = "Biography must be 2000 characters or fewer.";
      } else {
        candidate.bio = bio;
      }
    }

    if (hasField(body, "isAvailable")) {
      const isAvailable = parseBoolean(body.isAvailable);
      if (isAvailable === null) {
        errors.isAvailable = "Select a valid availability status.";
      } else {
        candidate.isAvailable = isAvailable;
      }
    }

    if (hasField(body, "workingDays")) {
      const rawDays = parseList(body.workingDays);
      const canonicalDays = rawDays.map(canonicalDay);
      if (rawDays.length === 0) {
        errors.workingDays = "Select at least one working day.";
      } else if (canonicalDays.some((day) => !day)) {
        errors.workingDays = "Working days contain an invalid day.";
      } else {
        candidate.workingDays = WEEK_DAYS.filter((day) => canonicalDays.includes(day));
      }
    }

    const timeFields = [
      ["availableFrom", "Available from time is invalid."],
      ["availableTo", "Available to time is invalid."],
      ["morningStart", "Morning session start time is invalid."],
      ["morningEnd", "Morning session end time is invalid."],
      ["eveningStart", "Evening session start time is invalid."],
      ["eveningEnd", "Evening session end time is invalid."]
    ];

    for (const [field, errorMessage] of timeFields) {
      if (hasField(body, field)) {
        const normalized = normalizeTime(body[field]);
        if (!normalized) {
          errors[field] = errorMessage;
        } else {
          candidate[field] = normalized;
        }
      }
    }

    if (hasField(body, "morningSessionEnabled")) {
      const enabled = parseBoolean(body.morningSessionEnabled);
      if (enabled === null) {
        errors.morningSessionEnabled = "Select a valid morning session setting.";
      } else {
        candidate.morningSessionEnabled = enabled;
      }
    }

    if (hasField(body, "eveningSessionEnabled")) {
      const enabled = parseBoolean(body.eveningSessionEnabled);
      if (enabled === null) {
        errors.eveningSessionEnabled = "Select a valid evening session setting.";
      } else {
        candidate.eveningSessionEnabled = enabled;
      }
    }

    if (hasField(body, "consultationDuration")) {
      const duration = parseNumber(body.consultationDuration);
      if (!Number.isFinite(duration) || !Number.isInteger(duration) || duration < 5 || duration > 240) {
        errors.consultationDuration = "Consultation duration must be between 5 and 240 minutes.";
      } else {
        candidate.consultationDuration = duration;
      }
    }

    if (!errors.availableFrom && !errors.availableTo && candidate.availableFrom >= candidate.availableTo) {
      errors.availableTo = "Available end time must be after start time.";
    }

    if (
      !errors.morningStart &&
      !errors.morningEnd &&
      candidate.morningSessionEnabled &&
      candidate.morningStart >= candidate.morningEnd
    ) {
      errors.morningEnd = "Morning session end time must be after start time.";
    }

    if (
      !errors.eveningStart &&
      !errors.eveningEnd &&
      candidate.eveningSessionEnabled &&
      candidate.eveningStart >= candidate.eveningEnd
    ) {
      errors.eveningEnd = "Evening session end time must be after start time.";
    }

    if (Object.keys(errors).length > 0) {
      removeUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0] || "Please fix the highlighted fields.",
        errors
      });
    }

    if (candidate.email !== (doctor.email || "").toLowerCase()) {
      const existing = await User.findOne({
        email: candidate.email,
        _id: { $ne: doctor._id }
      }).select("_id");
      if (existing) {
        removeUploadedFile(req.file);
        return res.status(409).json({
          success: false,
          message: "Email address is already in use.",
          errors: { email: "Email address is already in use." }
        });
      }
    }

    const fieldsToUpdate = [
      "name",
      "email",
      "phone",
      "gender",
      "dateOfBirth",
      "address",
      "registrationNumber",
      "specialization",
      "qualifications",
      "experience",
      "hospitalName",
      "consultationFee",
      "languages",
      "bio",
      "isAvailable",
      "workingDays",
      "availableFrom",
      "availableTo",
      "morningSessionEnabled",
      "morningStart",
      "morningEnd",
      "eveningSessionEnabled",
      "eveningStart",
      "eveningEnd",
      "consultationDuration"
    ];

    for (const field of fieldsToUpdate) {
      doctor[field] = candidate[field];
    }

    const previousPhoto = doctor.profilePhoto;
    if (req.file) {
      doctor.profilePhoto = `${req.protocol}://${req.get("host")}${PHOTO_MARKER}${req.file.filename}`;
      savedNewPhoto = true;
    }

    await doctor.save();

    if (req.file && previousPhoto && previousPhoto !== doctor.profilePhoto) {
      removeLocalProfilePhoto(previousPhoto);
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      doctor: serializeDoctor(doctor)
    });
  } catch (error) {
    if (req.file && !savedNewPhoto) {
      removeUploadedFile(req.file);
    }
    console.error("Update doctor profile error:", error);
    if (error?.name === "ValidationError") {
      const errors = {};
      for (const [field, detail] of Object.entries(error.errors || {})) {
        errors[field] = detail.message;
      }
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0] || "Validation failed.",
        errors
      });
    }
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email address is already in use.",
        errors: { email: "Email address is already in use." }
      });
    }
    if (error?.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid profile data provided."
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to update doctor profile. Please try again."
    });
  }
};
