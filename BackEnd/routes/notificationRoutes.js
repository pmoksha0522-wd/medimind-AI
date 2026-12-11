
import express from "express";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    notifications: []
  });
});

router.patch("/:id/read", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Notification marked as read"
  });
});

router.delete("/:id", protect, async (req, res) => {
  res.status(200).json({
    success: true,
    message: "Notification deleted"
  });
});

export default router;
