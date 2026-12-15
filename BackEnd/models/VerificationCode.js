import mongoose from "mongoose";

const verificationCodeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    code: {
      type: String,
      required: true,
      // Store hashed code for security
      select: false
    },
    codeHash: {
      type: String,
      required: true
    },
    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 } // Auto-delete expired documents
    },
    attempts: {
      type: Number,
      default: 0,
      max: 5
    },
    isUsed: {
      type: Boolean,
      default: false
    },
    lastAttemptAt: {
      type: Date,
      default: null
    },
    verifiedAt: {
      type: Date,
      default: null
    },
    ipAddress: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

// Index for cleaning up old records
verificationCodeSchema.index({ createdAt: 1 }, { expireAfterSeconds: 86400 });

const VerificationCode = mongoose.model("VerificationCode", verificationCodeSchema);

export default VerificationCode;
