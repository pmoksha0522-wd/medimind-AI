import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import {
  createPrediction,
  getPredictions,
  getPredictionById,
  deletePrediction
} from "../controllers/predictionController.js";

const router = express.Router();

router.use(protect, allowRoles("patient"));

router.post("/", createPrediction);
router.get("/", getPredictions);
router.get("/:id", getPredictionById);
router.delete("/:id", deletePrediction);

export default router;
