import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import {
  createSymptom,
  getPatientSymptoms,
  getSymptomById,
  updateSymptom,
  deleteSymptom,
  getSymptomStats,
  analyzeSymptoms
} from "../controllers/symptomController.js";

const router = express.Router();

// Protected routes - only authenticated patients can manage their own symptom records
router.get("/", protect, allowRoles("patient"), getPatientSymptoms);
router.post("/", protect, allowRoles("patient"), createSymptom);
router.post("/analyze", protect, allowRoles("patient"), analyzeSymptoms);
router.get("/stats", protect, allowRoles("patient"), getSymptomStats);
router.get("/:symptomId", protect, allowRoles("patient"), getSymptomById);
router.put("/:symptomId", protect, allowRoles("patient"), updateSymptom);
router.delete("/:symptomId", protect, allowRoles("patient"), deleteSymptom);

export default router;
