import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import User from "../models/User.js";

const GENDER_MAP = {
  male: "Male",
  female: "Female",
  other: "Other",
  "prefer not to say": "Prefer not to say",
  "": ""
};
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHOTO_MARKER = "/uploads/patient-profiles/";

const hasField = (body, field) => Object.prototype.hasOwnProperty.call(body || {}, field);

const canonicalGender = (value) => {
  if (typeof value !== "string") return null;
  const key = value.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(GENDER_MAP, key) ? GENDER_MAP[key] : null;
};

const canonicalBloodGroup = (value) => {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toUpperCase().replace(/\s+/g, "");
  if (!normalized) return "";
  return BLOOD_GROUPS.includes(normalized) ? normalized : null;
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

const computeAgeFromDob = (dateOfBirth) => {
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

const isValidPhone = (value) => {
  if (value.length > 30) return false;
  if (!/^[+\d][\d\s\-()]{5,24}$/.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
};

const parseNumber = (value) => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : NaN;
  }
  return NaN;
};

const serializePatient = (patient) => {
  const derivedAge = computeAgeFromDob(patient.dateOfBirth);
  const storedAge =
    patient.age !== null && patient.age !== undefined && Number.isFinite(Number(patient.age))
      ? Number(patient.age)
      : null;

  return {
    _id: patient._id,
    id: patient._id.toString(),
    role: patient.role,
    name: patient.name || "",
    email: patient.email || "",
    phone: patient.phone || "",
    age: derivedAge !== null ? derivedAge : storedAge,
    dateOfBirth: patient.dateOfBirth || "",
    gender: canonicalGender(patient.gender) || patient.gender || "",
    address: patient.address || "",
    bloodGroup: patient.bloodGroup || "",
    allergies: patient.allergies || "",
    medicalConditions: patient.medicalConditions || "",
    currentMedications: patient.currentMedications || "",
    previousMedicalHistory: patient.previousMedicalHistory || "",
    emergencyContact: patient.emergencyContact || "",
    profilePhoto: patient.profilePhoto || "",
    createdAt: patient.createdAt,
    updatedAt: patient.updatedAt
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
    const filePath = path.join(process.cwd(), "uploads", "patient-profiles", filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // Old photo cleanup is best-effort and should not fail the profile update.
  }
};

const getPatientFromRequest = async (req, res) => {
  const userId = req.user?.id;
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    res.status(401).json({ success: false, message: "Invalid session. Please log in again." });
    return null;
  }
  const patient = await User.findOne({ _id: userId, role: "patient" });
  if (!patient) {
    res.status(404).json({ success: false, message: "Patient profile not found." });
    return null;
  }
  return patient;
};

export const getPatientProfile = async (req, res) => {
  try {
    const patient = await getPatientFromRequest(req, res);
    if (!patient) return;

    return res.status(200).json({
      success: true,
      patient: serializePatient(patient)
    });
  } catch (error) {
    console.error("Get patient profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load patient profile. Please try again."
    });
  }
};

export const updatePatientProfile = async (req, res) => {
  let savedNewPhoto = false;
  try {
    const patient = await getPatientFromRequest(req, res);
    if (!patient) {
      removeUploadedFile(req.file);
      return;
    }

    const body = req.body || {};
    const errors = {};
    const candidate = {
      name: patient.name || "",
      email: (patient.email || "").toLowerCase(),
      phone: patient.phone || "",
      age: patient.age ?? null,
      dateOfBirth: patient.dateOfBirth || "",
      gender: canonicalGender(patient.gender) || patient.gender || "",
      address: patient.address || "",
      bloodGroup: patient.bloodGroup || "",
      allergies: patient.allergies || "",
      medicalConditions: patient.medicalConditions || "",
      currentMedications: patient.currentMedications || "",
      previousMedicalHistory: patient.previousMedicalHistory || "",
      emergencyContact: patient.emergencyContact || ""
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

    if (hasField(body, "dateOfBirth")) {
      const dob = typeof body.dateOfBirth === "string" ? body.dateOfBirth.trim() : "";
      if (dob && !isValidDateOfBirth(dob)) {
        errors.dateOfBirth = "Enter a valid date of birth that is not in the future.";
      } else {
        candidate.dateOfBirth = dob;
      }
    }

    if (hasField(body, "age")) {
      const rawAge = typeof body.age === "string" ? body.age.trim() : body.age;
      if (rawAge === "" || rawAge === null || rawAge === undefined) {
        candidate.age = null;
      } else {
        const age = parseNumber(rawAge);
        if (!Number.isFinite(age) || !Number.isInteger(age) || age < 0 || age > 125) {
          errors.age = "Age must be a whole number between 0 and 125.";
        } else {
          candidate.age = age;
        }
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

    if (hasField(body, "address")) {
      const address = typeof body.address === "string" ? body.address.trim() : "";
      if (address.length > 500) {
        errors.address = "Address must be 500 characters or fewer.";
      } else {
        candidate.address = address;
      }
    }

    if (hasField(body, "bloodGroup")) {
      const bloodGroup = canonicalBloodGroup(body.bloodGroup);
      if (bloodGroup === null) {
        errors.bloodGroup = "Select a valid blood group.";
      } else {
        candidate.bloodGroup = bloodGroup;
      }
    }

    const longTextFields = [
      ["allergies", "Known allergies"],
      ["medicalConditions", "Existing medical conditions"],
      ["currentMedications", "Current medications"],
      ["previousMedicalHistory", "Previous medical history"]
    ];

    for (const [field, label] of longTextFields) {
      if (!hasField(body, field)) continue;
      const value = typeof body[field] === "string" ? body[field].trim() : "";
      if (value.length > 2000) {
        errors[field] = `${label} must be 2000 characters or fewer.`;
      } else {
        candidate[field] = value;
      }
    }

    if (hasField(body, "emergencyContact")) {
      const emergencyContact =
        typeof body.emergencyContact === "string" ? body.emergencyContact.trim() : "";
      if (emergencyContact && !isValidPhone(emergencyContact)) {
        errors.emergencyContact = "Enter a valid emergency contact number (7 to 15 digits).";
      } else {
        candidate.emergencyContact = emergencyContact;
      }
    }

    if (candidate.dateOfBirth && !errors.dateOfBirth) {
      const derivedAge = computeAgeFromDob(candidate.dateOfBirth);
      if (derivedAge !== null) candidate.age = derivedAge;
    }

    if (Object.keys(errors).length > 0) {
      removeUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0] || "Please fix the highlighted fields.",
        errors
      });
    }

    if (candidate.email !== (patient.email || "").toLowerCase()) {
      const existing = await User.findOne({
        email: candidate.email,
        _id: { $ne: patient._id }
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
      "age",
      "dateOfBirth",
      "gender",
      "address",
      "bloodGroup",
      "allergies",
      "medicalConditions",
      "currentMedications",
      "previousMedicalHistory",
      "emergencyContact"
    ];

    for (const field of fieldsToUpdate) {
      patient[field] = candidate[field];
    }

    const previousPhoto = patient.profilePhoto;
    if (req.file) {
      patient.profilePhoto = `${req.protocol}://${req.get("host")}${PHOTO_MARKER}${req.file.filename}`;
      savedNewPhoto = true;
    }

    await patient.save();

    if (req.file && previousPhoto && previousPhoto !== patient.profilePhoto) {
      removeLocalProfilePhoto(previousPhoto);
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      patient: serializePatient(patient)
    });
  } catch (error) {
    if (req.file && !savedNewPhoto) {
      removeUploadedFile(req.file);
    }
    console.error("Update patient profile error:", error);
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
      message: "Unable to update patient profile. Please try again."
    });
  }
};
