import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { verifyAdmin } from "../middleware/chatAuth.js";
import {
  getDashboardStats,
  getAllUsers,
  getUser,
  createUser,
  updateUser,
  deactivateUser,
  deleteUser,
  getAllAppointments,
  updateAppointment,
  cancelAppointment,
  getAllDoctors,
  approveDoctorRegistration,
  rejectDoctorRegistration,
  activateDeactivateDoctor,
  getAllPatients,
  getPatientHistory,
  getSystemReports,
  getActivityLogs,
  createActivityLog
} from "../controllers/adminController.js";

const router = express.Router();

// All admin routes require authentication + admin role
router.use(protect, verifyAdmin);

// Dashboard
router.get("/dashboard", getDashboardStats);

// User Management
router.get("/users", getAllUsers);
router.get("/users/:userId", getUser);
router.post("/users", createUser);
router.put("/users/:userId", updateUser);
router.patch("/users/:userId/deactivate", deactivateUser);
router.delete("/users/:userId", deleteUser);

// Appointment Management
router.get("/appointments", getAllAppointments);
router.put("/appointments/:appointmentId", updateAppointment);
router.patch("/appointments/:appointmentId/cancel", cancelAppointment);

// Doctor Management & Approval
router.get("/doctors", getAllDoctors);
router.patch("/doctors/:doctorId/approve", approveDoctorRegistration);
router.patch("/doctors/:doctorId/reject", rejectDoctorRegistration);
router.patch("/doctors/:doctorId/status", activateDeactivateDoctor);

// Patient Management
router.get("/patients", getAllPatients);
router.get("/patients/:patientId/history", getPatientHistory);

// Reports & Analytics
router.get("/reports", getSystemReports);

// Activity Logs
router.get("/logs", getActivityLogs);
router.post("/logs", createActivityLog);

export default router;
