import mongoose from "mongoose";

const predictionSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    assessmentType: {
      type: String,
      enum: ["general", "diabetes", "heart", "bmi"],
      default: "general"
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    age: {
      type: Number,
      required: true,
      min: 1,
      max: 120
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer-not-to-say"],
      required: true
    },
    inputs: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    bmi: {
      type: Number,
      default: null
    },
    bmiCategory: {
      type: String,
      default: "Not calculated"
    },
    readings: {
      bloodPressure: { type: String, default: "" },
      glucose: { type: Number, default: null },
      cholesterol: { type: Number, default: null },
      heartRate: { type: Number, default: null }
    },
    score: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    risk: {
      type: String,
      enum: ["Low", "Moderate", "High"],
      required: true
    },
    summary: {
      type: String,
      default: ""
    },
    recommendations: {
      type: [String],
      default: []
    }
  },
  { timestamps: true }
);

predictionSchema.index({ patient: 1, createdAt: -1 });

const Prediction =
  mongoose.models.Prediction ||
  mongoose.model("Prediction", predictionSchema);

export default Prediction;
