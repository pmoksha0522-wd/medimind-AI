import mongoose from "mongoose";

const doseLogSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },
    time: {
      type: String,
      required: true,
      match: /^([01]\d|2[0-3]):[0-5]\d$/
    },
    status: {
      type: String,
      enum: ["Pending", "Taken", "Missed", "Skipped"],
      default: "Pending"
    },
    markedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const reminderSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true
    },

    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    medicineName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },

    dosage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    medicineType: {
      type: String,
      enum: ["Tablet", "Capsule", "Syrup", "Injection", "Other"],
      required: true,
      default: "Tablet"
    },

    frequency: {
      type: String,
      enum: ["Once Daily", "Twice Daily", "Three Times Daily", "Custom"],
      required: true,
      default: "Once Daily"
    },

    reminderTimes: {
      type: [String],
      required: true,
      validate: {
        validator: (times) => Array.isArray(times) && times.length > 0,
        message: "At least one reminder time is required"
      }
    },

    startDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },

    endDate: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}-\d{2}$/
    },

    foodInstructions: {
      type: String,
      enum: ["Before Food", "After Food", "With Food"],
      default: "After Food"
    },

    additionalNotes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000
    },

    doseStatus: {
      type: String,
      enum: ["Pending", "Taken", "Missed", "Skipped"],
      default: "Pending"
    },

    doseLogs: {
      type: [doseLogSchema],
      default: []
    }
  },
  { timestamps: true }
);

reminderSchema.index({ patient: 1, createdAt: -1 });
reminderSchema.index({ patient: 1, startDate: 1, endDate: 1 });

const Reminder =
  mongoose.models.Reminder ||
  mongoose.model("Reminder", reminderSchema);

export default Reminder;
