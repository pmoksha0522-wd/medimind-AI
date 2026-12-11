
import express from "express";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, async (req, res) => {
  try {
    const { symptoms } = req.body;

    if (!symptoms || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide symptoms"
      });
    }

    res.status(200).json({
      success: true,
      message: "Preliminary symptom assessment completed",
      result: "Consult a qualified doctor for diagnosis",
      symptoms
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
