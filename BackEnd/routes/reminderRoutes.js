import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import {
  createReminder,
  getReminders,
  getReminderById,
  updateReminder,
  deleteReminder,
  markDoseStatus
} from "../controllers/reminderController.js";

const router = express.Router();

// Protected routes - only authenticated patients can manage their own medicine reminders
router.use(protect, allowRoles("patient"));

router.get("/", getReminders);
router.post("/", createReminder);
router.patch("/:reminderId/dose", markDoseStatus);
router.get("/:reminderId", getReminderById);
router.put("/:reminderId", updateReminder);
router.delete("/:reminderId", deleteReminder);

export default router;
