import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
  getConsultationServices,
  getAvailableDoctors,
  getDoctorDetails,
  getAvailableSlots,
  getDoctorSchedule,
  updateDoctorSchedule,
  createAppointment,
  createAppointmentByDoctor,
  getPatientAppointments,
  getDoctorAppointments,
  updateAppointmentStatus,
  getAppointmentDetails,
  cancelAppointment,
  addDoctorNotes,
  getFollowUpAppointments,
  sendAppointmentReminder,
  generateVideoConsultationLink,
  recordVideoConsultationSession,
  getPatientAppointmentDashboard,
  getDoctorAppointmentDashboard,
  savePatientQuestionnaire,
  getAppointmentQuestionnaire
} from "../controllers/appointmentController.js";
import { createAppointmentPaymentOrder, selectPayAtClinic, verifyAppointmentPayment } from "../controllers/paymentController.js";

const router = express.Router();

// File upload configuration for documents
const uploadDir = path.join(process.cwd(), "uploads", "medical-documents");
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only PDF, JPG and PNG files are allowed"));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }
});

// Public routes
router.get("/services", getConsultationServices);
router.get("/doctors", getAvailableDoctors);
router.get("/doctors/:doctorId", getDoctorDetails);
router.get("/slots", getAvailableSlots);

// Protected routes
router.post("/", protect, upload.array("documents", 5), createAppointment);
router.post("/payment/order", protect, createAppointmentPaymentOrder);
router.post("/payment/verify", protect, verifyAppointmentPayment);
router.post("/payment/clinic", protect, selectPayAtClinic);
router.post("/doctor/create", protect, createAppointmentByDoctor);
router.get("/my-appointments", protect, getPatientAppointments);
router.get("/doctor/appointments", protect, getDoctorAppointments);
router.get("/doctor/schedule", protect, getDoctorSchedule);
router.put("/doctor/schedule", protect, updateDoctorSchedule);
router.get("/:appointmentId", protect, getAppointmentDetails);
router.put("/:appointmentId/status", protect, updateAppointmentStatus);
router.put("/:appointmentId/cancel", protect, cancelAppointment);

// New routes for advanced features
// Doctor Notes & Follow-ups
router.post("/:appointmentId/doctor-notes", protect, addDoctorNotes);
router.get("/follow-ups/list", protect, getFollowUpAppointments);

// Appointment Reminders
router.post("/:appointmentId/send-reminder", protect, sendAppointmentReminder);

// Video Consultation
router.post("/:appointmentId/video-link", protect, generateVideoConsultationLink);
router.put("/:appointmentId/video-session", protect, recordVideoConsultationSession);

// Dashboard
router.get("/dashboard/patient", protect, getPatientAppointmentDashboard);
router.get("/dashboard/doctor", protect, getDoctorAppointmentDashboard);

// Patient Questionnaire
router.post("/:appointmentId/questionnaire", protect, savePatientQuestionnaire);
router.get("/:appointmentId/questionnaire", protect, getAppointmentQuestionnaire);

export default router;
