import mongoose from "mongoose";

const healthAnalysisSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    periodStart: {
      type: String,
      required: true
    },
    periodEnd: {
      type: String,
      required: true
    },
    generatedAt: {
      type: Date,
      default: Date.now
    },
    metrics: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    },
    summary: {
      type: mongoose.Schema.Types.Mixed,
      required: true
    },
    insights: {
      type: [
        {
          title: { type: String, required: true },
          description: { type: String, required: true },
          tone: { type: String, default: "neutral" }
        }
      ],
      default: []
    },
    recommendations: {
      type: [String],
      default: []
    }
  },
  { timestamps: true }
);

healthAnalysisSchema.index({ patient: 1, generatedAt: -1 });

const HealthAnalysis =
  mongoose.models.HealthAnalysis ||
  mongoose.model("HealthAnalysis", healthAnalysisSchema);

export default HealthAnalysis;
