
import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    title: {
      type: String,
      required: true
    },

    message: {
      type: String,
      required: true
    },

    type: {
      type: String,
      enum: [
        "appointment",
        "appointment_request",
        "appointment_booked",
        "appointment_confirmed",
        "appointment_rejected",
        "appointment_completed",
        "appointment_cancelled",
        "reminder",
        "report",
        "system",
        "general"
      ],
      default: "general"
    },

    link: {
      type: String,
      default: ""
    },

    relatedAppointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Appointment",
      default: null
    },

    isRead: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

const Notification =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);

export default Notification;
