import mongoose from "mongoose";

const doctorAvailabilitySchema = new mongoose.Schema(
  {
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    date: {
      type: Date,
      required: true
    },
    timeSlots: [
      {
        startTime: String, // Format: "09:00"
        endTime: String,   // Format: "09:30"
        isBooked: {
          type: Boolean,
          default: false
        },
        appointmentId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Appointment",
          default: null
        }
      }
    ],
    consultationType: {
      type: String,
      enum: ["phone", "clinic", "home-visit", "video", "in-person"],
      required: true
    },
    isAvailable: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

doctorAvailabilitySchema.index({ doctor: 1, date: 1 });

const DoctorAvailability =
  mongoose.models.DoctorAvailability ||
  mongoose.model("DoctorAvailability", doctorAvailabilitySchema);

export default DoctorAvailability;
