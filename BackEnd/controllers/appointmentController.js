import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import DoctorAvailability from "../models/DoctorAvailability.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";

const escapeRegex = (value) =>
  String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Generate unique appointment ID
const generateAppointmentId = () => {
  const prefix = "APT";
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

const CONSULTATION_TYPES = ["video", "in-person", "phone", "clinic", "home-visit"];

const CONSULTATION_SERVICES = [
  "Standard Consultation",
  "Specialist Consultation",
  "Follow-up Consultation",
  "Second Opinion Consultation",
  "Preventive Health Consultation"
];

const CONSULTATION_REASONS = [
  "Fever",
  "Infection",
  "Headache",
  "Body Pain",
  "Cough and Cold",
  "Stomach Problems",
  "Skin Problems",
  "General Health Checkup",
  "Follow-up Consultation",
  "Other"
];

const LEGACY_CONSULTATION_REASONS = [
  "Fever or infection",
  "Pain or discomfort",
  "Respiratory problems",
  "Heart-related concerns",
  "Digestive problems",
  "General health concerns",
  "Mental wellness"
];

const ALLOWED_CONSULTATION_REASONS = new Set([
  ...CONSULTATION_REASONS,
  ...LEGACY_CONSULTATION_REASONS
]);

const CONSULTATION_TYPE_LABELS = {
  video: "Video Call Consultation",
  "in-person": "In-Person Consultation",
  phone: "Phone Call Consultation",
  clinic: "Clinic Consultation",
  "home-visit": "Home Visit Consultation"
};

// Legacy availability types remain supported for the new consultation choices.
const getAvailabilityConsultationTypes = (consultationType) => {
  if (consultationType === "video") return ["video", "phone"];
  if (consultationType === "in-person") return ["in-person", "clinic"];
  if (consultationType === "clinic") return ["clinic", "in-person"];
  return [consultationType];
};

const parseReasonsInput = (rawReasons, legacyReason) => {
  let values = [];

  if (Array.isArray(rawReasons)) {
    values = rawReasons;
  } else if (typeof rawReasons === "string" && rawReasons.trim()) {
    const trimmed = rawReasons.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        values = Array.isArray(parsed) ? parsed : [trimmed];
      } catch {
        values = [trimmed];
      }
    } else {
      values = trimmed.split(",");
    }
  }

  if (values.length === 0 && typeof legacyReason === "string") {
    values = [legacyReason];
  }

  const normalized = [];
  values.forEach((item) => {
    const value = typeof item === "string" ? item.trim() : "";
    if (value && !normalized.includes(value)) {
      normalized.push(value);
    }
  });

  return normalized;
};

const validatePatientReasons = (reasons, rawSymptoms) => {
  if (!reasons.length) {
    return { error: "Please select at least one reason for consultation" };
  }

  if (reasons.some((reason) => !ALLOWED_CONSULTATION_REASONS.has(reason))) {
    return { error: "Please select a valid reason for consultation" };
  }

  const symptoms = typeof rawSymptoms === "string" ? rawSymptoms.trim() : "";
  const hasOther = reasons.includes("Other");

  if (hasOther && !symptoms) {
    return { error: "Please describe your symptoms" };
  }

  return {
    normalizedReasons: reasons,
    legacyReason: hasOther ? "Other" : reasons[0],
    symptoms: hasOther ? symptoms : ""
  };
};

const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

const isValidPhone = (value) => {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
};

const normalizeGender = (value) => {
  const gender = String(value || "").trim().toLowerCase();
  return ["male", "female", "other"].includes(gender) ? gender : "";
};

// Canonical patient questionnaire questions (legacy completed records only)

// Get all consultation services
export const getConsultationServices = async (req, res) => {
  try {
    const services = [
      {
        id: 1,
        name: "Standard Consultation",
        description: "General health consultation with a qualified medical professional",
        details: [
          "General health consultation",
          "Common health concerns",
          "Basic medical guidance"
        ],
        icon: "stethoscope"
      },
      {
        id: 2,
        name: "Specialist Consultation",
        description: "Consultation with a specialist doctor for specialized medical concerns",
        details: [
          "Consultation with specialist doctor",
          "Heart, skin, neurological, respiratory concerns",
          "Specialist selection available"
        ],
        icon: "heart"
      },
      {
        id: 3,
        name: "Follow-up Consultation",
        description: "Review of previous consultation and treatment progress",
        details: [
          "Review previous consultation",
          "Discuss treatment progress",
          "Follow-up health guidance"
        ],
        icon: "check-circle"
      },
      {
        id: 4,
        name: "Second Opinion Consultation",
        description: "Get another medical opinion on your health condition",
        details: [
          "Get another medical opinion",
          "Review existing medical reports",
          "Discuss treatment options"
        ],
        icon: "users"
      },
      {
        id: 5,
        name: "Preventive Health Consultation",
        description: "General health assessment and preventive healthcare guidance",
        details: [
          "General health assessment",
          "Preventive healthcare guidance",
          "Lifestyle and wellness consultation"
        ],
        icon: "shield"
      }
    ];

    res.status(200).json({
      success: true,
      services
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get available doctors based on filters
export const getAvailableDoctors = async (req, res) => {
  try {
    const {
      specialization,
      consultationType,
      search,
      availability,
      sort
    } = req.query;

<<<<<<< HEAD
    const filter = { role: "doctor", isDirectoryListed: { $ne: false } };
=======
    const filter = { role: "doctor" };
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    const availabilityMode =
      typeof availability === "string" ? availability.trim().toLowerCase() : "available";

    if (availabilityMode !== "all") {
      filter.isAvailable = availabilityMode === "unavailable" ? false : true;
    }

    if (specialization && specialization !== "all") {
      filter.specialization = {
        $regex: escapeRegex(String(specialization).trim()),
        $options: "i"
      };
    }

    if (search && String(search).trim()) {
      filter.name = {
        $regex: escapeRegex(String(search).trim()),
        $options: "i"
      };
    }

    const sortOptions = {
      name: { name: 1 },
      experience: { experience: -1, name: 1 },
      rating: { rating: -1, name: 1 },
      "fee-low": { consultationFee: 1, name: 1 },
      "fee-high": { consultationFee: -1, name: 1 }
    };
    const sortOption = sortOptions[String(sort || "")] || {
      isAvailable: -1,
      rating: -1,
      name: 1
    };

    let doctors = await User.find(filter)
      .select(
        "name specialization qualifications experience hospitalName clinicAddress consultationFee languages rating bio profilePhoto availableServices isAvailable workingDays availableFrom availableTo morningSessionEnabled morningStart morningEnd eveningSessionEnabled eveningStart eveningEnd consultationDuration"
      )
      .sort(sortOption)
      .lean();

    // Filter by consultation type if needed (only if availableServices is set)
    // Video Call and In-Person are new booking choices, so all available doctors
    // can receive them even if their legacy availableServices list predates them.
    if (
      consultationType &&
      doctors.length > 0 &&
      !["video", "in-person"].includes(consultationType)
    ) {
      doctors = doctors.filter(doc => {
        if (doc.availableServices && Array.isArray(doc.availableServices)) {
          return doc.availableServices.includes(consultationType);
        }
        return true;
      });
    }

    res.status(200).json({
      success: true,
      count: doctors.length,
      doctors: doctors || []
    });
  } catch (error) {
    console.error("Error fetching doctors:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get doctor details
export const getDoctorDetails = async (req, res) => {
  try {
    const { doctorId } = req.params;

    if (!mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid doctor ID"
      });
    }

    const doctor = await User.findOne({
      _id: doctorId,
      role: "doctor"
    }).select("-password");

    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Doctor not found"
      });
    }

    res.status(200).json({
      success: true,
      doctor
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get available time slots for a doctor
export const getAvailableSlots = async (req, res) => {
  try {
    const { doctorId, date, consultationType } = req.query;

    if (!doctorId || !date || !consultationType) {
      return res.status(400).json({
        success: false,
        message: "Doctor ID, date, and consultation type are required"
      });
    }

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

<<<<<<< HEAD
    if ([0, 6].includes(targetDate.getDay())) {
      return res.status(200).json({ success: true, slots: [] });
    }

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    const availabilityTypes = getAvailabilityConsultationTypes(consultationType);
    const availabilityQuery = {
      doctor: doctorId,
      date: { $gte: targetDate, $lt: nextDate },
      isAvailable: true
    };

    let availability = await DoctorAvailability.findOne({
      ...availabilityQuery,
      consultationType
    });

    if (!availability && availabilityTypes.length > 1) {
      availability = await DoctorAvailability.findOne({
        ...availabilityQuery,
        consultationType: { $in: availabilityTypes.slice(1) }
      });
    }

<<<<<<< HEAD
    const baseSlots = availability
      ? availability.timeSlots.map(slot => ({
          startTime: slot.startTime,
          endTime: slot.endTime,
          isBooked: Boolean(slot.isBooked)
        }))
      : [
        { startTime: "09:00", endTime: "09:30", isBooked: false },
        { startTime: "10:00", endTime: "10:30", isBooked: false },
        { startTime: "11:00", endTime: "11:30", isBooked: false },
        { startTime: "14:00", endTime: "14:30", isBooked: false },
        { startTime: "15:00", endTime: "15:30", isBooked: false },
        { startTime: "16:00", endTime: "16:30", isBooked: false }
      ];

    // Appointments also reserve default slots when a doctor has no explicit
    // DoctorAvailability record. Include those bookings in the response too.
    const bookedAppointments = await Appointment.find({
      doctor: doctorId,
      appointmentDate: { $gte: targetDate, $lt: nextDate },
      status: { $in: ["pending", "confirmed"] }
    }).select("appointmentTime -_id");
    const bookedTimes = new Set(bookedAppointments.map(item => item.appointmentTime));
    const availableSlots = baseSlots.map(slot => ({
      ...slot,
      isBooked: slot.isBooked || bookedTimes.has(slot.startTime)
    }));

    res.status(200).json({
      success: true,
      slots: availableSlots,
      message: availability ? undefined : "Default slots available"
=======
    if (!availability) {
      // Return default time slots if none exist
      const defaultSlots = [
        { startTime: "09:00", endTime: "09:30", isBooked: false },
        { startTime: "10:00", endTime: "10:30", isBooked: false },
        { startTime: "11:00", endTime: "11:30", isBooked: false },
        { startTime: "02:00", endTime: "02:30", isBooked: false },
        { startTime: "03:00", endTime: "03:30", isBooked: false },
        { startTime: "04:00", endTime: "04:30", isBooked: false }
      ];

      return res.status(200).json({
        success: true,
        slots: defaultSlots,
        message: "Default slots available"
      });
    }

    const availableSlots = availability.timeSlots.filter(slot => !slot.isBooked);

    res.status(200).json({
      success: true,
      slots: availableSlots
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Create appointment
export const createAppointment = async (req, res) => {
  try {
    const userId = req.user.id;

    const parseJsonField = (value) => {
      if (typeof value !== "string") return value;
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    };

    const rawPatientDetails = parseJsonField(req.body.patientDetails) || {};
    const rawLocation = parseJsonField(req.body.location) || {};
    const rawBasicInfo = parseJsonField(req.body.basicInfo) || {};

    const {
      consultationService,
      consultationType,
      bookingFor,
      reason,
      reasons: rawReasons,
      symptoms,
      symptomStartDate,
      symptomDuration,
      previousDoctorConsultation,
      previousCondition,
      appointmentDate,
      appointmentTime,
      doctorId,
      consultationFee,
      additionalCharges,
      termsAccepted
    } = req.body;

    const termsAgreed = termsAccepted === true || termsAccepted === "true";
    if (!termsAgreed) {
      return res.status(400).json({
        success: false,
        message: "You must accept the terms and conditions"
      });
    }

    if (!doctorId || !appointmentDate || !appointmentTime) {
      return res.status(400).json({
        success: false,
        message: "Doctor, appointment date, and time are required"
      });
    }

    if (!CONSULTATION_TYPES.includes(consultationType)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid consultation type"
      });
    }

    const normalizedBookingFor = bookingFor === "someone-else" ? "someone-else" : "myself";
    const name = String(rawPatientDetails.name || "").trim();
    const age = Number.parseInt(rawPatientDetails.age, 10);
    const gender = normalizeGender(rawPatientDetails.gender);
    const phone = String(rawPatientDetails.phone || "").trim();
    const email = String(rawPatientDetails.email || "").trim();
    const relationship = String(rawPatientDetails.relationship || "").trim();

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Name is required"
      });
    }

    if (
      String(rawPatientDetails.age ?? "").trim() === "" ||
      Number.isNaN(age) ||
      !Number.isInteger(age) ||
      age < 1 ||
      age > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Age must be a valid number between 1 and 120"
      });
    }

    if (!gender) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid gender"
      });
    }

    if (!isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid mobile number"
      });
    }

    if (email && !isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address"
      });
    }

    if (normalizedBookingFor === "someone-else" && !relationship) {
      return res.status(400).json({
        success: false,
        message: "Relationship is required"
      });
    }

    const normalizedReasons = parseReasonsInput(
      rawReasons ?? rawBasicInfo.appointmentReasons,
      reason ?? rawBasicInfo.appointmentReason
    );
    const reasonValidation = validatePatientReasons(normalizedReasons, symptoms);

    if (reasonValidation.error) {
      return res.status(400).json({
        success: false,
        message: reasonValidation.error
      });
    }

    const normalizedReason = reasonValidation.legacyReason;
    const savedSymptoms = reasonValidation.symptoms;

    // Verify doctor exists
    const doctor = await User.findOne({ _id: doctorId, role: "doctor" });
    if (!doctor) {
      return res.status(404).json({
        success: false,
        message: "Selected doctor not found"
      });
    }

    // Check slot availability before booking
    const targetDate = new Date(appointmentDate);
    targetDate.setHours(0, 0, 0, 0);

<<<<<<< HEAD
    if (Number.isNaN(targetDate.getTime()) || [0, 6].includes(targetDate.getDay())) {
      return res.status(400).json({
        success: false,
        message: "Appointments are available Monday through Friday only"
      });
    }

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    const availabilityQuery = {
      doctor: doctorId,
      date: { $gte: targetDate, $lt: nextDate }
    };
    const availabilityTypes = getAvailabilityConsultationTypes(consultationType);

    let availability = await DoctorAvailability.findOne({
      ...availabilityQuery,
      consultationType
    });

    if (!availability && availabilityTypes.length > 1) {
      availability = await DoctorAvailability.findOne({
        ...availabilityQuery,
        consultationType: { $in: availabilityTypes.slice(1) }
      });
    }

    if (availability) {
      const timeSlot = availability.timeSlots.find(
        slot => slot.startTime === appointmentTime && !slot.isBooked
      );

      if (!timeSlot) {
        return res.status(400).json({
          success: false,
          message: "Selected time slot is not available"
        });
      }
    }

    // Check for existing appointment at same time
    const existingAppointment = await Appointment.findOne({
      doctor: doctorId,
      appointmentDate: { $gte: targetDate, $lt: nextDate },
      appointmentTime,
      status: { $in: ["pending", "confirmed"] }
    });

    if (existingAppointment) {
<<<<<<< HEAD
      return res.status(409).json({
=======
      return res.status(400).json({
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        success: false,
        message: "This time slot is already booked"
      });
    }

    const appointmentId = generateAppointmentId();
    const consultationFeeValue = Number(consultationFee) || doctor.consultationFee || 0;
    const additionalChargesValue = Number(additionalCharges) || 0;
    const totalAmount = consultationFeeValue + additionalChargesValue;

    // Handle uploaded documents
    const uploadedDocuments = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach(file => {
        uploadedDocuments.push({
          fileName: file.originalname,
          fileUrl: `/uploads/medical-documents/${file.filename}`,
          fileType: file.mimetype,
          uploadedAt: new Date()
        });
      });
    }

    const patientUser = await User.findById(userId).select("name email phone age gender");
    const basicAge = Number.parseInt(rawBasicInfo.age, 10);
    const normalizedBasicInfo = {
      fullName: String(rawBasicInfo.fullName || rawBasicInfo.name || patientUser?.name || name).trim(),
      age: Number.isInteger(basicAge) ? basicAge : age,
      gender: normalizeGender(rawBasicInfo.gender || patientUser?.gender || gender) || gender,
      mobileNumber: String(rawBasicInfo.mobileNumber || rawBasicInfo.phone || patientUser?.phone || phone).trim(),
      emailAddress: String(rawBasicInfo.emailAddress || rawBasicInfo.email || patientUser?.email || email).trim(),
      appointmentReason: normalizedReason,
      appointmentReasons: normalizedReasons
    };

    const patientDetails = {
      name,
      age,
      gender,
      phone,
      email,
      relationship: normalizedBookingFor === "someone-else" ? relationship : ""
    };

    const normalizedLocation = {
      country: String(rawLocation.country || "India").trim() || "India",
      state: String(rawLocation.state || "").trim(),
      city: String(rawLocation.city || "").trim(),
      areaOrPincode: String(rawLocation.areaOrPincode || "").trim(),
      fullAddress: String(rawLocation.fullAddress || "").trim(),
      landmark: String(rawLocation.landmark || "").trim()
    };

    const normalizedService = CONSULTATION_SERVICES.includes(consultationService)
      ? consultationService
      : "Standard Consultation";

    // Create appointment with the completed pre-booking questionnaire
    const appointment = new Appointment({
      appointmentId,
      patient: userId,
      doctor: doctorId,
      consultationService: normalizedService,
      consultationType,
      bookingFor: normalizedBookingFor,
      patientDetails,
      reason: normalizedReason,
      reasons: normalizedReasons,
      symptoms: savedSymptoms,
      symptomStartDate: symptomStartDate ? new Date(symptomStartDate) : undefined,
      symptomDuration: typeof symptomDuration === "string" ? symptomDuration.trim() : "",
      previousDoctorConsultation:
        previousDoctorConsultation === "true" || previousDoctorConsultation === true,
      previousCondition: typeof previousCondition === "string" ? previousCondition.trim() : "",
      uploadedDocuments,
      location: normalizedLocation,
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      consultationFee: consultationFeeValue,
      additionalCharges: additionalChargesValue,
      totalAmount,
      status: "pending",
      termsAccepted: true,
      clinicAddress: doctor.clinicAddress || null,
      patientQuestionnaire: {
        patient: userId,
        doctor: doctorId,
        basicInfo: normalizedBasicInfo,
        bookingFor: normalizedBookingFor,
        recipientDetails: {
          name,
          age,
          gender,
          mobileNumber: phone,
          emailAddress: email,
          relationship: normalizedBookingFor === "someone-else" ? relationship : ""
        },
        symptoms: savedSymptoms,
        reasons: normalizedReasons,
        consultationType,
        medicalQuestions: [],
        completedAt: new Date(),
        isCompleted: true
      }
    });

    const savedAppointment = await appointment.save();

    // Update availability if exists
    if (availability) {
      const slotIndex = availability.timeSlots.findIndex(
        slot => slot.startTime === appointmentTime
      );

      if (slotIndex !== -1) {
        availability.timeSlots[slotIndex].isBooked = true;
        availability.timeSlots[slotIndex].appointmentId = savedAppointment._id;
        await availability.save();
      }
    }

    // Create notifications
    const typeLabel = CONSULTATION_TYPE_LABELS[consultationType] || consultationType;
    const doctorNotification = new Notification({
      recipient: doctorId,
      type: "appointment_request",
      title: "New Appointment Request",
      message: `${name} has requested a ${typeLabel} appointment for ${normalizedService}`,
      relatedAppointment: savedAppointment._id,
      isRead: false
    });
    await doctorNotification.save();

    const patientNotification = new Notification({
      recipient: userId,
      type: "appointment_booked",
      title: "Appointment Request Submitted",
      message: `Your appointment request has been submitted. ID: ${appointmentId}`,
      relatedAppointment: savedAppointment._id,
      isRead: false
    });
    await patientNotification.save();

    res.status(201).json({
      success: true,
      message: "Appointment created successfully",
      appointment: savedAppointment,
      appointmentId
    });
  } catch (error) {
    console.error("Appointment creation error:", error);
<<<<<<< HEAD
    if (error.code === 11000 && error.keyPattern?.appointmentTime) {
      return res.status(409).json({
        success: false,
        message: "This time slot was just booked. Please select another time."
      });
    }
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create appointment"
    });
  }
};

// Create appointment by doctor for patient
export const createAppointmentByDoctor = async (req, res) => {
  try {
    const doctorId = req.user.id;
    
    // Verify user is a doctor
    const doctor = await User.findById(doctorId);
    if (doctor.role !== "doctor") {
      return res.status(403).json({
        success: false,
        message: "Only doctors can create appointments"
      });
    }

    // Parse JSON fields that come as strings from FormData
    let patientDetails = req.body.patientDetails;
    
    if (typeof patientDetails === "string") {
      try {
        patientDetails = JSON.parse(patientDetails);
      } catch (e) {
        console.error("Error parsing patientDetails:", e);
      }
    }

    // Convert age to number if it's a string
    if (patientDetails.age && typeof patientDetails.age === "string") {
      patientDetails.age = parseInt(patientDetails.age, 10);
    }

    // Validate required patient details
    if (!patientDetails.name || !patientDetails.gender || !patientDetails.phone) {
      return res.status(400).json({
        success: false,
        message: "Patient details incomplete: Name, Gender, and Phone are required"
      });
    }

    if (!patientDetails.age || isNaN(patientDetails.age)) {
      return res.status(400).json({
        success: false,
        message: "Patient age is required and must be a valid number"
      });
    }

    const {
      reason,
      symptoms,
      appointmentDate,
      appointmentTime,
      consultationType,
      consultationFee,
      notes
    } = req.body;

    // Validation
    if (!appointmentDate || !appointmentTime || !consultationType) {
      return res.status(400).json({
        success: false,
        message: "Appointment date, time, and consultation type are required"
      });
    }

    if (!reason || !symptoms) {
      return res.status(400).json({
        success: false,
        message: "Reason and symptoms are required"
      });
    }

    // Check slot availability before booking
    const targetDate = new Date(appointmentDate);
    targetDate.setHours(0, 0, 0, 0);

    const nextDate = new Date(targetDate);
    nextDate.setDate(nextDate.getDate() + 1);

    // Check for existing appointment at same time (for this doctor)
    const existingAppointment = await Appointment.findOne({
      doctor: doctorId,
      appointmentDate: { $gte: targetDate, $lt: nextDate },
      appointmentTime,
      status: { $in: ["pending", "confirmed"] }
    });

    if (existingAppointment) {
<<<<<<< HEAD
      return res.status(409).json({
=======
      return res.status(400).json({
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
        success: false,
        message: "This time slot is already booked for this doctor"
      });
    }

    const appointmentId = generateAppointmentId();

    // Create appointment - Find or create a temporary patient ID
    // For now, we'll store patient details but link to doctor
    const appointment = new Appointment({
      appointmentId,
      patient: null,  // No patient account associated
      doctor: doctorId,
      consultationService: "Doctor Created Appointment",
      consultationType,
      bookingFor: "patient",
      patientDetails,
      reason,
      symptoms,
      symptomStartDate: new Date(),
      symptomDuration: "ongoing",
      previousDoctorConsultation: false,
      previousCondition: "",
      uploadedDocuments: [],
      location: {
        country: "India",
        state: "",
        city: "",
        areaOrPincode: "",
        fullAddress: "",
        landmark: ""
      },
      appointmentDate: new Date(appointmentDate),
      appointmentTime,
      consultationFee: consultationFee || doctor.consultationFee || 500,
      additionalCharges: 0,
      totalAmount: consultationFee || doctor.consultationFee || 500,
      status: "confirmed",  // Doctor-created appointments are auto-confirmed
      termsAccepted: true,
      clinicAddress: doctor.clinicAddress || null,
      doctorNotes: notes || ""
    });

    const savedAppointment = await appointment.save();

    res.status(201).json({
      success: true,
      message: "Appointment created successfully",
      appointment: savedAppointment,
      appointmentId
    });
  } catch (error) {
    console.error("Appointment creation by doctor error:", error);
<<<<<<< HEAD
    if (error.code === 11000 && error.keyPattern?.appointmentTime) {
      return res.status(409).json({
        success: false,
        message: "This time slot was just booked. Please select another time."
      });
    }
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    res.status(500).json({
      success: false,
      message: error.message || "Failed to create appointment"
    });
  }
};

// Get patient appointments
export const getPatientAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    let filter = { patient: userId };
    if (status) {
      filter.status = status;
    }

    const appointments = await Appointment.find(filter)
      .populate("doctor", "name specialization consultationFee profilePhoto")
      .sort({ appointmentDate: -1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get doctor appointments
export const getDoctorAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { status } = req.query;

    // Verify user is a doctor
    const user = await User.findById(userId);
    if (user.role !== "doctor") {
      return res.status(403).json({
        success: false,
        message: "Only doctors can view their appointments"
      });
    }

    let filter = { doctor: userId };
    if (status) {
      filter.status = status;
    }

    const appointments = await Appointment.find(filter)
      .populate("patient", "name email phone age gender")
      .sort({ appointmentDate: -1 });

    res.status(200).json({
      success: true,
      count: appointments.length,
      appointments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update appointment status (doctor action)
export const updateAppointmentStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const { appointmentId } = req.params;
    const { status, rejectionReason } = req.body;

    if (!status || !["confirmed", "rejected", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.doctor.toString() !== userId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this appointment"
      });
    }

    appointment.status = status;
    if (status === "rejected") {
      appointment.rejectionReason = rejectionReason || "Rejected by doctor";
    }

    const updatedAppointment = await appointment.save();

    // Create notification for patient
    const notificationData = {
      recipient: appointment.patient,
      type: `appointment_${status}`,
      title: `Appointment ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your appointment (${appointment.appointmentId}) has been ${status}`,
      relatedAppointment: appointmentId,
      isRead: false
    };

    const notification = new Notification(notificationData);
    await notification.save();

    res.status(200).json({
      success: true,
      message: `Appointment ${status} successfully`,
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get appointment details
export const getAppointmentDetails = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.id;

    const appointment = await Appointment.findById(appointmentId)
      .populate("patient", "name email phone age gender address")
      .populate("doctor", "name specialization experience qualifications consultationFee clinicAddress profilePhoto");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Check authorization
    const patientId = appointment.patient?._id?.toString();
    const assignedDoctorId = appointment.doctor?._id?.toString();

    if (
      patientId !== userId &&
      assignedDoctorId !== userId &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this appointment"
      });
    }

    res.status(200).json({
      success: true,
      appointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Cancel appointment
export const cancelAppointment = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.id;

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.patient.toString() !== userId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this appointment"
      });
    }

    if (["completed", "cancelled"].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a ${appointment.status} appointment`
      });
    }

    appointment.status = "cancelled";
    const updatedAppointment = await appointment.save();

    // Create notifications
    const doctorNotification = new Notification({
      recipient: appointment.doctor,
      type: "appointment_cancelled",
      title: "Appointment Cancelled",
      message: `Appointment ${appointment.appointmentId} has been cancelled`,
      relatedAppointment: appointmentId,
      isRead: false
    });
    await doctorNotification.save();

    res.status(200).json({
      success: true,
      message: "Appointment cancelled successfully",
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Add Doctor Notes & Follow-up
export const addDoctorNotes = async (req, res) => {
  try {
    const userId = req.user.id;
    const { appointmentId } = req.params;
    const { note, isPrivate, followUpRequired, followUpDate, followUpReason } = req.body;

    if (!note) {
      return res.status(400).json({
        success: false,
        message: "Note is required"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Verify user is the doctor for this appointment
    if (appointment.doctor.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Only the assigned doctor can add notes"
      });
    }

    // Add follow-up note
    appointment.followUpNotes.push({
      doctorId: userId,
      note,
      isPrivate: isPrivate || false,
      createdAt: new Date()
    });

    // Update follow-up info if provided
    if (followUpRequired) {
      appointment.followUpRequired = true;
      appointment.followUpDate = followUpDate ? new Date(followUpDate) : null;
      appointment.followUpReason = followUpReason || null;
    }

    const updatedAppointment = await appointment.save();

    // Create notification for patient (if note is not private)
    if (!isPrivate) {
      const notification = new Notification({
        recipient: appointment.patient,
        type: "doctor_note_added",
        title: "Doctor Added Notes",
        message: "Your doctor has added notes to your appointment",
        relatedAppointment: appointmentId,
        isRead: false
      });
      await notification.save();
    }

    res.status(200).json({
      success: true,
      message: "Doctor notes added successfully",
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Follow-up Appointments
export const getFollowUpAppointments = async (req, res) => {
  try {
    const userId = req.user.id;
    const { userRole } = req.query;

    let filter = { followUpRequired: true, followUpDate: { $exists: true, $ne: null } };

    if (userRole === "doctor") {
      filter.doctor = userId;
    } else {
      filter.patient = userId;
    }

    const followUps = await Appointment.find(filter)
      .populate("patient", "name email phone")
      .populate("doctor", "name specialization consultationFee")
      .sort({ followUpDate: 1 });

    res.status(200).json({
      success: true,
      count: followUps.length,
      followUps
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Send Appointment Reminder
export const sendAppointmentReminder = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { reminderType } = req.body;

    const appointment = await Appointment.findById(appointmentId)
      .populate("patient", "email phone name")
      .populate("doctor", "name specialization");

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    const reminderText = `Hi ${appointment.patient.name}, this is a reminder for your appointment with Dr. ${appointment.doctor.name} on ${new Date(appointment.appointmentDate).toLocaleDateString()} at ${appointment.appointmentTime}. Appointment ID: ${appointment.appointmentId}`;

    // TODO: Integrate with email/SMS service
    // For now, we just log and mark as sent
    console.log(`[EMAIL REMINDER] ${appointment.patient.email}: ${reminderText}`);
    console.log(`[SMS REMINDER] ${appointment.patient.phone}: ${reminderText}`);

    appointment.reminderSent = true;
    appointment.reminderSentAt = new Date();
    appointment.reminderType = reminderType || "both";

    const updatedAppointment = await appointment.save();

    // Create notification
    const notification = new Notification({
      recipient: appointment.patient._id,
      type: "appointment_reminder",
      title: "Appointment Reminder",
      message: reminderText,
      relatedAppointment: appointmentId,
      isRead: false
    });
    await notification.save();

    res.status(200).json({
      success: true,
      message: "Reminder sent successfully",
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Generate Video Consultation Link
export const generateVideoConsultationLink = async (req, res) => {
  try {
    const userId = req.user.id;
    const { appointmentId } = req.params;
    const { provider } = req.body;

    if (!["zoom", "google-meet", "jitsi", "custom"].includes(provider)) {
      return res.status(400).json({
        success: false,
        message: "Invalid video provider"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Verify user is doctor or patient
    if (
      appointment.doctor.toString() !== userId &&
      appointment.patient.toString() !== userId
    ) {
      return res.status(403).json({
        success: false,
        message: "Not authorized"
      });
    }

    // Generate link (in real implementation, integrate with Zoom/Google Meet API)
    let videoLink = "";
    switch (provider) {
      case "zoom":
        // TODO: Create Zoom meeting via API
        videoLink = `https://zoom.us/j/appointment-${appointmentId}`;
        break;
      case "google-meet":
        // TODO: Create Google Meet via API
        videoLink = `https://meet.google.com/appointment-${appointmentId}`;
        break;
      case "jitsi":
        videoLink = `https://meet.jit.si/medimind-${appointmentId}`;
        break;
      case "custom":
        videoLink = `${process.env.CUSTOM_VIDEO_URL}/room/${appointmentId}`;
        break;
    }

    appointment.videoConsultationLink = videoLink;
    appointment.videoConsultationProvider = provider;

    const updatedAppointment = await appointment.save();

    // Create notification for both patient and doctor
    [appointment.patient, appointment.doctor].forEach(async (userId) => {
      const notification = new Notification({
        recipient: userId,
        type: "video_consultation_link_generated",
        title: "Video Consultation Link Ready",
        message: `Video consultation link has been generated for your appointment`,
        relatedAppointment: appointmentId,
        isRead: false
      });
      await notification.save();
    });

    res.status(200).json({
      success: true,
      message: "Video consultation link generated",
      appointment: updatedAppointment,
      videoLink
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Save patient questionnaire
export const savePatientQuestionnaire = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { basicInfo, medicalQuestions } = req.body || {};
    const userId = req.user.id;

    if (!appointmentId || !appointmentId.match(/^[a-fA-F0-9]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Only the patient who booked the appointment can submit the questionnaire
    if (!appointment.patient || appointment.patient.toString() !== String(userId)) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to submit a questionnaire for this appointment"
      });
    }

    // Prevent duplicate submissions for the same appointment
    if (appointment.patientQuestionnaire?.isCompleted) {
      return res.status(409).json({
        success: false,
        message: "Questionnaire has already been submitted for this appointment"
      });
    }

    if (["cancelled", "rejected"].includes(appointment.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot submit a questionnaire for a ${appointment.status} appointment`
      });
    }

    // Validate basic information
    if (!basicInfo || typeof basicInfo !== "object") {
      return res.status(400).json({
        success: false,
        message: "Basic patient information is required"
      });
    }

    const fullName = typeof basicInfo.fullName === "string" ? basicInfo.fullName.trim() : "";
    const age = Number.parseInt(basicInfo.age, 10);
    const gender = normalizeGender(basicInfo.gender);
    const mobileNumber = typeof basicInfo.mobileNumber === "string" ? basicInfo.mobileNumber.trim() : "";
    const emailAddress = typeof basicInfo.emailAddress === "string" ? basicInfo.emailAddress.trim() : "";

    if (!fullName || fullName.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Name is required and must be under 100 characters"
      });
    }

    if (
      String(basicInfo.age ?? "").trim() === "" ||
      !Number.isInteger(age) ||
      age < 1 ||
      age > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Age must be a valid number between 1 and 120"
      });
    }

    if (!gender) {
      return res.status(400).json({
        success: false,
        message: "Please select your gender"
      });
    }

    if (!isValidPhone(mobileNumber)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid mobile number"
      });
    }

    if (!isValidEmail(emailAddress) || emailAddress.length > 254) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address"
      });
    }

    const rawReasons =
      req.body?.reasons ??
      basicInfo.appointmentReasons ??
      req.body?.reason ??
      basicInfo.appointmentReason;
    const normalizedReasons = parseReasonsInput(rawReasons, basicInfo.appointmentReason);
    const reasonValidation = validatePatientReasons(
      normalizedReasons,
      req.body?.symptoms
    );

    if (reasonValidation.error) {
      return res.status(400).json({
        success: false,
        message: reasonValidation.error
      });
    }

    const appointmentReason = reasonValidation.legacyReason;
    const savedSymptoms = reasonValidation.symptoms;

    const existingQuestionnaire = appointment.patientQuestionnaire || {};
    const bookingFor = existingQuestionnaire.bookingFor || appointment.bookingFor || "myself";
    const recipientSource = existingQuestionnaire.recipientDetails || appointment.patientDetails || {};
    const consultationType =
      existingQuestionnaire.consultationType || appointment.consultationType || "";

    const questionnaire = {
      patient: appointment.patient,
      doctor: appointment.doctor,
      basicInfo: {
        fullName,
        age,
        gender,
        mobileNumber,
        emailAddress,
        appointmentReason,
        appointmentReasons: normalizedReasons
      },
      bookingFor,
      recipientDetails: {
        name: recipientSource.name || fullName,
        age: recipientSource.age || age,
        gender: recipientSource.gender || gender,
        mobileNumber: recipientSource.mobileNumber || recipientSource.phone || mobileNumber,
        emailAddress: recipientSource.emailAddress || recipientSource.email || "",
        relationship: recipientSource.relationship || ""
      },
      symptoms: savedSymptoms,
      reasons: normalizedReasons,
      consultationType,
      medicalQuestions: [],
      completedAt: new Date(),
      isCompleted: true
    };

    // Atomic conditional update prevents duplicate submissions under concurrent requests
    const updatedAppointment = await Appointment.findOneAndUpdate(
      {
        _id: appointmentId,
        patient: userId,
        "patientQuestionnaire.isCompleted": { $ne: true }
      },
      {
        $set: {
          patientQuestionnaire: questionnaire,
          reason: appointmentReason,
          reasons: normalizedReasons,
          symptoms: savedSymptoms
        }
      },
      { new: true, runValidators: true }
    )
      .populate("patient", "name email phone age gender")
      .populate("doctor", "name specialization");

    if (!updatedAppointment) {
      return res.status(409).json({
        success: false,
        message: "Questionnaire has already been submitted for this appointment"
      });
    }

    res.status(200).json({
      success: true,
      message: "Questionnaire submitted successfully",
      appointment: updatedAppointment,
      questionnaire: updatedAppointment.patientQuestionnaire
    });
  } catch (error) {
    console.error("Error saving questionnaire:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to submit questionnaire"
    });
  }
};

// Get appointment questionnaire
export const getAppointmentQuestionnaire = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const userId = req.user.id;

    if (!appointmentId || !appointmentId.match(/^[a-fA-F0-9]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: "Invalid appointment ID"
      });
    }

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    // Verify authorization: patient, assigned doctor, or admin
    const isPatient = appointment.patient && appointment.patient.toString() === String(userId);
    const isDoctor = appointment.doctor && appointment.doctor.toString() === String(userId);
    const isAdmin = req.user.role === "admin";

    if (!isPatient && !isDoctor && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to access this appointment"
      });
    }

    res.status(200).json({
      success: true,
      questionnaire: appointment.patientQuestionnaire || null
    });
  } catch (error) {
    console.error("Error fetching questionnaire:", error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Record Video Consultation Session
export const recordVideoConsultationSession = async (req, res) => {
  try {
    const userId = req.user.id;
    const { appointmentId } = req.params;
    const { action, startedAt, endedAt, recordingUrl } = req.body;

    const appointment = await Appointment.findById(appointmentId);

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found"
      });
    }

    if (appointment.doctor.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: "Only the doctor can record session"
      });
    }

    if (action === "start") {
      appointment.videoConsultationStartedAt = new Date(startedAt);
    } else if (action === "end") {
      appointment.videoConsultationEndedAt = new Date(endedAt);
      if (startedAt && endedAt) {
        const duration = (new Date(endedAt) - new Date(startedAt)) / (1000 * 60);
        appointment.videoConsultationDuration = Math.round(duration);
      }
    }

    if (recordingUrl) {
      appointment.videoRecordingUrl = recordingUrl;
    }

    const updatedAppointment = await appointment.save();

    res.status(200).json({
      success: true,
      message: "Video consultation session recorded",
      appointment: updatedAppointment
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Appointment Dashboard (Patient View)
export const getPatientAppointmentDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all appointments with counts by status
    const appointments = await Appointment.find({ patient: userId })
      .populate("doctor", "name specialization profilePhoto")
      .sort({ appointmentDate: -1 });

    const stats = {
      total: appointments.length,
      pending: appointments.filter(a => a.status === "pending").length,
      confirmed: appointments.filter(a => a.status === "confirmed").length,
      completed: appointments.filter(a => a.status === "completed").length,
      cancelled: appointments.filter(a => a.status === "cancelled").length,
      rejected: appointments.filter(a => a.status === "rejected").length
    };

    // Get upcoming appointments
    const now = new Date();
    const upcoming = appointments.filter(a => new Date(a.appointmentDate) > now && a.status === "confirmed");

    // Get past appointments
    const past = appointments.filter(a => new Date(a.appointmentDate) <= now && ["completed", "cancelled"].includes(a.status));

    // Get follow-ups requiring action
    const followUps = appointments.filter(a => a.followUpRequired && a.followUpDate && new Date(a.followUpDate) > now);

    res.status(200).json({
      success: true,
      stats,
      upcomingAppointments: upcoming.slice(0, 5),
      pastAppointments: past.slice(0, 5),
      followUpAppointments: followUps.slice(0, 3),
      totalAppointments: appointments.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get Appointment Dashboard (Doctor View)
export const getDoctorAppointmentDashboard = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all appointments with counts by status
    const appointments = await Appointment.find({ doctor: userId })
      .populate("patient", "name email phone")
      .sort({ appointmentDate: -1 });

    const stats = {
      total: appointments.length,
      pending: appointments.filter(a => a.status === "pending").length,
      confirmed: appointments.filter(a => a.status === "confirmed").length,
      completed: appointments.filter(a => a.status === "completed").length,
      cancelled: appointments.filter(a => a.status === "cancelled").length,
      rejected: appointments.filter(a => a.status === "rejected").length
    };

    // Get pending requests
    const pending = appointments.filter(a => a.status === "pending");

<<<<<<< HEAD
    // Keep the doctor's calendar populated with every active booked slot.
    const calendarAppointments = appointments
      .filter(a => ["pending", "confirmed"].includes(a.status))
      .sort((a, b) => {
        const dateDifference = new Date(a.appointmentDate) - new Date(b.appointmentDate);
        return dateDifference || String(a.appointmentTime).localeCompare(String(b.appointmentTime));
      });

=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    // Get today's appointments
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const todayAppointments = appointments.filter(
      a => new Date(a.appointmentDate) >= today && new Date(a.appointmentDate) < tomorrow && a.status === "confirmed"
    );

    // Get follow-ups to schedule
    const followUpsNeeded = appointments.filter(a => a.followUpRequired);

    res.status(200).json({
      success: true,
      stats,
      pendingRequests: pending,
<<<<<<< HEAD
      calendarAppointments,
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
      todayAppointments,
      followUpsNeeded: followUpsNeeded.slice(0, 5),
      totalAppointments: appointments.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
