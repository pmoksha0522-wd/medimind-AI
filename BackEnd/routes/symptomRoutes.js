
import express from "express";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    symptoms: []
  });
});

router.post("/", protect, async (req, res) => {
  res.status(201).json({
    success: true,
    message: "Symptoms recorded successfully",
    data: req.body
  });
});

export default router;
