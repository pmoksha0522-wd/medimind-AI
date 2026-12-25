import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "./models/User.js";
import connectDB from "./config/db.js";

dotenv.config();

const password = "Test@123";
const doctorProfiles = [
  {
    name: "Dr. Rajesh Patel",
    email: "rajesh@medimind.com",
    phone: "+91-9876500201",
    age: 42,
    gender: "male",
    specialization: "General Physician",
    qualifications: ["MBBS", "MD Internal Medicine"],
    experience: 15,
    hospitalName: "MediMind General Care",
    clinicAddress: "MediMind General Care, Mumbai, Maharashtra",
    consultationFee: 500,
    bio: "General physician providing primary and preventive care.",
    rating: 4.8,
    availableServices: ["phone", "clinic", "home-visit"],
  },
  {
    name: "Dr. Moksha Sharma",
    email: "moksha@medimind.com",
    phone: "+91-9876500202",
    age: 38,
    gender: "female",
    specialization: "Pediatrician",
    qualifications: ["MBBS", "MD Pediatrics"],
    experience: 11,
    hospitalName: "MediMind Children's Clinic",
    clinicAddress: "MediMind Children's Clinic, Mumbai, Maharashtra",
    consultationFee: 1250,
    bio: "Pediatrician supporting children's health and development.",
    rating: 4.9,
    availableServices: ["phone", "clinic"],
  },
  {
    name: "Dr. Saloni Verma",
    email: "saloni@medimind.com",
    phone: "+91-9876500203",
    age: 40,
    gender: "female",
    specialization: "Dermatologist",
    qualifications: ["MBBS", "MD Dermatology"],
    experience: 12,
    hospitalName: "MediMind Skin Care",
    clinicAddress: "MediMind Skin Care, Pune, Maharashtra",
    consultationFee: 750,
    bio: "Dermatologist focused on medical and preventive skin care.",
    rating: 4.8,
    availableServices: ["phone", "clinic"],
  },
  {
    name: "Dr. Sujal Mehta",
    email: "sujal@medimind.com",
    phone: "+91-9876500204",
    age: 45,
    gender: "male",
    specialization: "Cardiologist",
    qualifications: ["MBBS", "MD General Medicine", "DM Cardiology"],
    experience: 18,
    hospitalName: "MediMind Heart Centre",
    clinicAddress: "MediMind Heart Centre, Ahmedabad, Gujarat",
    consultationFee: 1000,
    bio: "Cardiologist providing heart health assessment and follow-up care.",
    rating: 4.9,
    availableServices: ["phone", "clinic"],
  },
];

async function seedRequestedDoctors() {
  try {
    await connectDB();
    const hashedPassword = await bcrypt.hash(password, 12);

    for (const profile of doctorProfiles) {
      const existing = await User.findOne({ email: profile.email }).select("role");
      if (existing && existing.role !== "doctor") {
        throw new Error(`${profile.email} is already registered as a non-doctor account`);
      }

      await User.findOneAndUpdate(
        { email: profile.email },
        {
          $set: {
            ...profile,
            password: hashedPassword,
            role: "doctor",
            isAvailable: true,
            isVerified: true,
          },
        },
        { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
      );
    }

    console.log(`Created or updated ${doctorProfiles.length} doctor accounts.`);
    console.log(`Doctor login password: ${password}`);
    console.log("Use verification code 1234 when prompted by the current login flow.");
    for (const doctor of doctorProfiles) console.log(`${doctor.name} — ${doctor.email}`);
  } catch (error) {
    console.error("Doctor account setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  }
}

seedRequestedDoctors();
