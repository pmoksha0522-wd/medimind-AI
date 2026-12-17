
import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    password: {
      type: String,
      required: true
    },
    role: {
      type: String,
      enum: ["patient", "doctor", "admin"],
      default: "patient"
    },
    phone: {
      type: String,
      default: ""
    },
    age: {
      type: Number,
      default: null
    },
    dateOfBirth: {
      type: String,
      default: ""
    },
    gender: {
      type: String,
      default: ""
    },
    address: {
      type: String,
      default: ""
    },
    // Patient-specific fields
    bloodGroup: {
      type: String,
      default: ""
    },
    allergies: {
      type: String,
      default: ""
    },
    medicalConditions: {
      type: String,
      default: ""
    },
    currentMedications: {
      type: String,
      default: ""
    },
    previousMedicalHistory: {
      type: String,
      default: ""
    },
    emergencyContact: {
      type: String,
      default: ""
    },
    // Doctor-specific fields
    registrationNumber: {
      type: String,
      default: "",
      trim: true
    },
    specialization: {
      type: String,
      default: null
    },
    qualifications: {
      type: [String],
      default: []
    },
    experience: {
      type: Number,
      default: null
    },
    hospitalName: {
      type: String,
      default: "",
      trim: true
    },
    clinicAddress: {
      type: String,
      default: null
    },
    consultationFee: {
      type: Number,
      default: 0
    },
    languages: {
      type: [String],
      default: []
    },
    bio: {
      type: String,
      default: ""
    },
    workingDays: {
      type: [String],
      default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
    },
    availableFrom: {
      type: String,
      default: "09:00"
    },
    availableTo: {
      type: String,
      default: "17:00"
    },
    morningSessionEnabled: {
      type: Boolean,
      default: true
    },
    morningStart: {
      type: String,
      default: "09:00"
    },
    morningEnd: {
      type: String,
      default: "12:00"
    },
    eveningSessionEnabled: {
      type: Boolean,
      default: true
    },
    eveningStart: {
      type: String,
      default: "16:00"
    },
    eveningEnd: {
      type: String,
      default: "20:00"
    },
    consultationDuration: {
      type: Number,
      default: 30,
      min: 5,
      max: 240
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    profilePhoto: {
      type: String,
      default: null
    },
    isAvailable: {
      type: Boolean,
      default: true
    },
<<<<<<< HEAD
    isDirectoryListed: {
      type: Boolean,
      default: true
    },
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    availableServices: {
      type: [String],
      enum: ["phone", "clinic", "home-visit"],
      default: ["phone", "clinic"]
    },
    // Verification status
    isVerified: {
      type: Boolean,
      default: false
    },
    lastVerificationAt: {
      type: Date,
      default: null
    },
    verificationAttempts: {
      type: Number,
      default: 0
    }
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
