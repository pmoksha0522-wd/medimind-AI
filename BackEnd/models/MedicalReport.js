
import mongoose from "mongoose";

const medicalReportSchema = new mongoose.Schema(
  {
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    reportType: {
      type: String,
      enum: [
        "blood-test",
        "x-ray",
        "mri",
        "ct-scan",
        "prescription",
        "other"
      ],
      default: "other"
    },

    description: {
      type: String,
      default: ""
    },

    fileName: {
      type: String,
      default: ""
    },

    fileUrl: {
      type: String,
      required: true
    },

    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    reportDate: {
      type: Date,
      default: Date.now
    }
  },
  { timestamps: true }
);

medicalReportSchema.index({ patient: 1, reportDate: -1 });

const MedicalReport =
  mongoose.models.MedicalReport ||
  mongoose.model("MedicalReport", medicalReportSchema);

export default MedicalReport;
