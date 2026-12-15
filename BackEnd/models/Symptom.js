import mongoose from "mongoose";

const symptomSchema = new mongoose.Schema(
  {
    recordId: {
      type: String,
      unique: true,
      sparse: true
    },
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    patientName: {
      type: String,
      default: "",
      trim: true
    },
    symptoms: {
      type: [String],
      required: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    },
    duration: {
      type: String,
      enum: ["Today", "1 day", "2-3 days", "4-7 days", "More than a week"],
      required: true
    },
    severity: {
      type: String,
      enum: ["mild", "moderate", "severe"],
      default: "moderate"
    },
    additionalNotes: {
      type: String,
      default: "",
      trim: true
    },
    source: {
      type: String,
      enum: ["form", "chatbot"],
      default: "form"
    },
    aiPrediction: {
      type: String,
      default: "",
      trim: true
    },
    recommendedActions: {
      type: [String],
      default: []
    },
    checkerResult: {
      type: String,
      default: "",
      trim: true
    },
    possibleConditions: {
      type: [
        {
          name: { type: String, required: true },
          likelihood: { type: String, default: "Lower" },
          note: { type: String, default: "" }
        }
      ],
      default: []
    },
    analysisUrgency: {
      type: String,
      enum: ["low", "moderate", "high", ""],
      default: ""
    },
    isResolved: {
      type: Boolean,
      default: false
    },
    resolvedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// Index for efficient queries
symptomSchema.index({ patient: 1, createdAt: -1 });
symptomSchema.index({ patient: 1, isResolved: 1 });

const Symptom = mongoose.models.Symptom || mongoose.model("Symptom", symptomSchema);

export default Symptom;
