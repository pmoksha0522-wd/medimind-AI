
import mongoose from "mongoose";

const reminderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      default: ""
    },

    reminderType: {
      type: String,
      enum: ["medicine", "appointment", "checkup", "other"],
      default: "medicine"
    },

    medicineName: {
      type: String,
      default: ""
    },

    dosage: {
      type: String,
      default: ""
    },

    frequency: {
      type: String,
      enum: ["once", "daily", "weekly", "monthly"],
      default: "daily"
    },

    scheduledAt: {
      type: Date,
      required: true
    },

    isActive: {
      type: Boolean,
      default: true
    },

    isCompleted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

reminderSchema.index({ user: 1, scheduledAt: 1 });

const Reminder =
  mongoose.models.Reminder ||
  mongoose.model("Reminder", reminderSchema);

export default Reminder;
