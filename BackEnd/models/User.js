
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
    gender: {
      type: String,
      default: ""
    },
    address: {
      type: String,
      default: ""
    },
    // Doctor-specific fields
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
    clinicAddress: {
      type: String,
      default: null
    },
    consultationFee: {
      type: Number,
      default: 0
    },
    bio: {
      type: String,
      default: ""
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
    availableServices: {
      type: [String],
      enum: ["phone", "clinic", "home-visit"],
      default: ["phone", "clinic"]
    }
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
