import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import {
  getHealthAnalysisSummary,
  generateHealthAnalysis,
  getHealthAnalysisHistory,
  deleteHealthAnalysis
} from "../controllers/healthAnalysisController.js";

const router = express.Router();

router.use(protect, allowRoles("patient"));

router.get("/summary", getHealthAnalysisSummary);
router.get("/history", getHealthAnalysisHistory);
router.post("/", generateHealthAnalysis);
router.delete("/:id", deleteHealthAnalysis);

export default router;
