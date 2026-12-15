
import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import profilePhotoUpload from "../config/profilePhotoUpload.js";
import patientPhotoUpload from "../config/patientPhotoUpload.js";
import {
  getDoctorProfile,
  updateDoctorProfile
} from "../controllers/profileController.js";
import {
  getPatientProfile,
  updatePatientProfile
} from "../controllers/patientProfileController.js";

const router = express.Router();

const handleProfilePhotoUpload = (req, res, next) => {
  profilePhotoUpload.single("profilePhoto")(req, res, (error) => {
    if (!error) return next();
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Profile photo must be 5MB or smaller."
        : error.message || "Unable to upload profile photo.";
    return res.status(400).json({ success: false, message });
  });
};

const handlePatientPhotoUpload = (req, res, next) => {
  patientPhotoUpload.single("profilePhoto")(req, res, (error) => {
    if (!error) return next();
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Profile photo must be 5MB or smaller."
        : error.message || "Unable to upload profile photo.";
    return res.status(400).json({ success: false, message });
  });
};

router.get("/doctor", protect, allowRoles("doctor"), getDoctorProfile);
router.put(
  "/doctor",
  protect,
  allowRoles("doctor"),
  handleProfilePhotoUpload,
  updateDoctorProfile
);

router.get("/patient", protect, allowRoles("patient"), getPatientProfile);
router.put(
  "/patient",
  protect,
  allowRoles("patient"),
  handlePatientPhotoUpload,
  updatePatientProfile
);

router.get("/", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Profile route working",
    user: req.user
  });
});

router.put("/", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Profile update route working"
  });
});

export default router;
