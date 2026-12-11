
import express from "express";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    reminders: []
  });
});

router.post("/", protect, async (req, res) => {
  res.status(201).json({
    success: true,
    message: "Reminder created successfully"
  });
});

router.put("/:id", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Reminder updated successfully"
  });
});

router.delete("/:id", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Reminder deleted successfully"
  });
});

export default router;
