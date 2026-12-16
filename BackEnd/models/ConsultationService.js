import mongoose from "mongoose";

const consultationServiceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      enum: [
        "Standard Consultation",
        "Specialist Consultation",
        "Follow-up Consultation",
        "Second Opinion Consultation",
        "Preventive Health Consultation"
      ]
    },
    description: {
      type: String,
      required: true
    },
    details: {
      type: [String],
      default: []
    },
    icon: {
      type: String,
      default: null
    },
    consultationTypes: {
      type: [String],
      enum: ["phone", "clinic", "home-visit"],
      default: ["phone", "clinic"]
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

const ConsultationService =
  mongoose.models.ConsultationService ||
  mongoose.model("ConsultationService", consultationServiceSchema);

export default ConsultationService;
