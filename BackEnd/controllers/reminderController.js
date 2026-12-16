import mongoose from "mongoose";
import Reminder from "../models/Reminder.js";
import User from "../models/User.js";

const MEDICINE_TYPES = ["Tablet", "Capsule", "Syrup", "Injection", "Other"];
const FREQUENCIES = [
  "Once Daily",
  "Twice Daily",
  "Three Times Daily",
  "Custom"
];
const FOOD_INSTRUCTIONS = ["Before Food", "After Food", "With Food"];
const DOSE_STATUSES = ["Pending", "Taken", "Missed", "Skipped"];
const FREQUENCY_TIME_COUNTS = {
  "Once Daily": 1,
  "Twice Daily": 2,
  "Three Times Daily": 3
};
const MAX_CUSTOM_TIMES = 12;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;

const generateRecordId = () => {
  const stamp = Date.now().toString(36).toUpperCase().slice(-7);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `MED-${stamp}-${random}`;
};

const matchOption = (value, options) => {
  if (typeof value !== "string") return "";
  const cleaned = value.trim().toLowerCase();
  return options.find((option) => option.toLowerCase() === cleaned) || "";
};

const isValidDateString = (value) => {
  if (typeof value !== "string" || !DATE_REGEX.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const normalizeTime = (value) => {
  if (typeof value !== "string") return "";
  const match = value.trim().match(TIME_REGEX);
  if (!match) return "";
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return "";
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

const validateMedicinePayload = (body = {}) => {
  const errors = {};
  const readText = (value) => (typeof value === "string" ? value.trim() : "");

  const medicineName = readText(body.medicineName);
  if (!medicineName) {
    errors.medicineName = "Medicine name is required";
  } else if (medicineName.length > 120) {
    errors.medicineName = "Medicine name must be 120 characters or less";
  }

  const dosage = readText(body.dosage);
  if (!dosage) {
    errors.dosage = "Dosage is required";
  } else if (dosage.length > 100) {
    errors.dosage = "Dosage must be 100 characters or less";
  }

  const medicineType = matchOption(body.medicineType, MEDICINE_TYPES);
  if (!medicineType) {
    errors.medicineType = `Medicine type must be one of: ${MEDICINE_TYPES.join(", ")}`;
  }

  const frequency = matchOption(body.frequency, FREQUENCIES);
  if (!frequency) {
    errors.frequency = `Frequency must be one of: ${FREQUENCIES.join(", ")}`;
  }

  let reminderTimes = [];
  const rawTimes = Array.isArray(body.reminderTimes)
    ? body.reminderTimes
    : body.reminderTimes != null
      ? [body.reminderTimes]
      : [];

  if (rawTimes.length === 0) {
    errors.reminderTimes = "At least one reminder time is required";
  } else {
    const normalized = [];
    for (const raw of rawTimes) {
      const time = normalizeTime(raw);
      if (!time) {
        errors.reminderTimes = "Reminder times must use a valid HH:mm format";
        break;
      }
      if (normalized.includes(time)) {
        errors.reminderTimes = "Reminder times must be unique";
        break;
      }
      normalized.push(time);
    }

    if (!errors.reminderTimes) {
      normalized.sort();
      if (frequency && frequency !== "Custom") {
        const expected = FREQUENCY_TIME_COUNTS[frequency];
        if (normalized.length !== expected) {
          errors.reminderTimes = `${frequency} requires exactly ${expected} reminder time${
            expected > 1 ? "s" : ""
          }`;
        }
      } else if (frequency === "Custom" && normalized.length > MAX_CUSTOM_TIMES) {
        errors.reminderTimes = `Custom frequency allows up to ${MAX_CUSTOM_TIMES} reminder times`;
      }
      reminderTimes = normalized;
    }
  }

  const startDate = readText(body.startDate);
  if (!isValidDateString(startDate)) {
    errors.startDate = "A valid start date (YYYY-MM-DD) is required";
  }

  const endDate = readText(body.endDate);
  if (!isValidDateString(endDate)) {
    errors.endDate = "A valid end date (YYYY-MM-DD) is required";
  }

  if (!errors.startDate && !errors.endDate && startDate > endDate) {
    errors.endDate = "End date must be on or after the start date";
  }

  const foodInstructions = matchOption(body.foodInstructions, FOOD_INSTRUCTIONS);
  if (!foodInstructions) {
    errors.foodInstructions = `Instructions must be one of: ${FOOD_INSTRUCTIONS.join(", ")}`;
  }

  const additionalNotes = readText(body.additionalNotes);
  if (additionalNotes.length > 2000) {
    errors.additionalNotes = "Additional notes must be 2000 characters or less";
  }

  return {
    errors,
    data: {
      medicineName,
      dosage,
      medicineType,
      frequency,
      reminderTimes,
      startDate,
      endDate,
      foodInstructions,
      additionalNotes
    }
  };
};

const handleError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error);

  if (error.name === "ValidationError") {
    const firstError = Object.values(error.errors || {})[0];
    return res.status(400).json({
      success: false,
      message: firstError?.message || "Invalid medicine reminder data"
    });
  }

  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid medicine reminder ID"
    });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate medicine reminder record"
    });
  }

  if (
    error.name === "MongooseServerSelectionError" ||
    error.name === "MongoNetworkError" ||
    error.name === "MongoServerSelectionError"
  ) {
    return res.status(503).json({
      success: false,
      message: "Database is currently unavailable. Please try again."
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage
  });
};

const validateSession = (req, res) => {
  const userId = req.user?.id;
  if (!mongoose.isValidObjectId(userId)) {
    res.status(401).json({
      success: false,
      message: "Invalid session. Please login again."
    });
    return null;
  }
  return userId;
};

// Create a medicine reminder for the logged-in patient
export const createReminder = async (req, res) => {
  try {
    const userId = validateSession(req, res);
    if (!userId) return;

    const patient = await User.findById(userId).select("_id role");
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient account not found"
      });
    }
    if (patient.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can manage medicine reminders"
      });
    }

    const { errors, data } = validateMedicinePayload(req.body || {});
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors
      });
    }

    const reminder = await Reminder.create({
      recordId: generateRecordId(),
      patient: userId,
      ...data,
      doseStatus: "Pending",
      doseLogs: []
    });

    res.status(201).json({
      success: true,
      message: "Medicine reminder added successfully",
      reminder
    });
  } catch (error) {
    return handleError(res, error, "Failed to add medicine reminder");
  }
};

// Get all medicine reminders belonging to the logged-in patient
export const getReminders = async (req, res) => {
  try {
    const userId = validateSession(req, res);
    if (!userId) return;

    const filter = { patient: userId };
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.medicineName = { $regex: escaped, $options: "i" };
    }

    const reminders = await Reminder.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reminders.length,
      reminders
    });
  } catch (error) {
    return handleError(res, error, "Failed to fetch medicine reminders");
  }
};

// Get a single medicine reminder owned by the logged-in patient
export const getReminderById = async (req, res) => {
  try {
    const userId = validateSession(req, res);
    if (!userId) return;

    const { reminderId } = req.params;
    if (!mongoose.isValidObjectId(reminderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine reminder ID"
      });
    }

    const reminder = await Reminder.findOne({
      _id: reminderId,
      patient: userId
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Medicine reminder not found"
      });
    }

    res.status(200).json({
      success: true,
      reminder
    });
  } catch (error) {
    return handleError(res, error, "Failed to fetch medicine reminder");
  }
};

// Update a medicine reminder owned by the logged-in patient
export const updateReminder = async (req, res) => {
  try {
    const userId = validateSession(req, res);
    if (!userId) return;

    const { reminderId } = req.params;
    if (!mongoose.isValidObjectId(reminderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine reminder ID"
      });
    }

    const reminder = await Reminder.findOne({
      _id: reminderId,
      patient: userId
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Medicine reminder not found"
      });
    }

    const { errors, data } = validateMedicinePayload(req.body || {});
    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: Object.values(errors)[0],
        errors
      });
    }

    Object.assign(reminder, data);
    await reminder.save();

    res.status(200).json({
      success: true,
      message: "Medicine reminder updated successfully",
      reminder
    });
  } catch (error) {
    return handleError(res, error, "Failed to update medicine reminder");
  }
};

// Delete a medicine reminder owned by the logged-in patient
export const deleteReminder = async (req, res) => {
  try {
    const userId = validateSession(req, res);
    if (!userId) return;

    const { reminderId } = req.params;
    if (!mongoose.isValidObjectId(reminderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine reminder ID"
      });
    }

    const reminder = await Reminder.findOneAndDelete({
      _id: reminderId,
      patient: userId
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Medicine reminder not found"
      });
    }

    res.status(200).json({
      success: true,
      message: "Medicine reminder deleted successfully"
    });
  } catch (error) {
    return handleError(res, error, "Failed to delete medicine reminder");
  }
};

// Mark a specific scheduled dose as Pending / Taken / Missed / Skipped
export const markDoseStatus = async (req, res) => {
  try {
    const userId = validateSession(req, res);
    if (!userId) return;

    const { reminderId } = req.params;
    if (!mongoose.isValidObjectId(reminderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid medicine reminder ID"
      });
    }

    const body = req.body || {};
    const status = matchOption(body.status, DOSE_STATUSES);
    if (!status) {
      return res.status(400).json({
        success: false,
        message: `Dose status must be one of: ${DOSE_STATUSES.join(", ")}`
      });
    }

    const date = typeof body.date === "string" ? body.date.trim() : "";
    if (!isValidDateString(date)) {
      return res.status(400).json({
        success: false,
        message: "A valid dose date (YYYY-MM-DD) is required"
      });
    }

    const time = normalizeTime(body.time);
    if (!time) {
      return res.status(400).json({
        success: false,
        message: "A valid dose time (HH:mm) is required"
      });
    }

    const reminder = await Reminder.findOne({
      _id: reminderId,
      patient: userId
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Medicine reminder not found"
      });
    }

    if (date < reminder.startDate || date > reminder.endDate) {
      return res.status(400).json({
        success: false,
        message: "Dose date is outside this medicine course"
      });
    }

    if (!reminder.reminderTimes.includes(time)) {
      return res.status(400).json({
        success: false,
        message: "Dose time is not scheduled for this medicine"
      });
    }

    const logIndex = reminder.doseLogs.findIndex(
      (log) => log.date === date && log.time === time
    );

    if (status === "Pending") {
      if (logIndex >= 0) {
        reminder.doseLogs.splice(logIndex, 1);
      }
      const latestLog = [...reminder.doseLogs].sort(
        (a, b) => new Date(b.markedAt || 0) - new Date(a.markedAt || 0)
      )[0];
      reminder.doseStatus = latestLog?.status || "Pending";
    } else {
      const markedAt = new Date();
      if (logIndex >= 0) {
        reminder.doseLogs[logIndex].status = status;
        reminder.doseLogs[logIndex].markedAt = markedAt;
      } else {
        reminder.doseLogs.push({ date, time, status, markedAt });
      }
      reminder.doseStatus = status;
    }

    await reminder.save();

    res.status(200).json({
      success: true,
      message:
        status === "Pending"
          ? "Dose status reset to pending"
          : `Dose marked as ${status}`,
      reminder
    });
  } catch (error) {
    return handleError(res, error, "Failed to update dose status");
  }
};
