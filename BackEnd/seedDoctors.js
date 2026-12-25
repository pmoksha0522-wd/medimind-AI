import crypto from "crypto";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "./models/User.js";
import connectDB from "./config/db.js";

dotenv.config();

const doctorProfiles = [
  {
    name: "Dr. Maya Sharma",
    email: "maya.sharma@medimind.com",
    phone: "+91-9876500101",
    age: 39,
    gender: "female",
    specialization: "General Physician",
    qualifications: ["MBBS", "MD Internal Medicine"],
    experience: 13,
    hospitalName: "MediMind Care Centre",
    clinicAddress: "MediMind Care Centre, Mumbai, Maharashtra",
    consultationFee: 600,
    bio: "General physician focused on preventive care and adult medicine.",
    rating: 4.9,
    availableServices: ["phone", "clinic", "home-visit"],
  },
  {
    name: "Dr. Arjun Mehta",
    email: "arjun.mehta@medimind.com",
    phone: "+91-9876500102",
    age: 44,
    gender: "male",
    specialization: "Cardiologist",
    qualifications: ["MBBS", "MD General Medicine", "DM Cardiology"],
    experience: 17,
    hospitalName: "MediMind Heart Institute",
    clinicAddress: "MediMind Heart Institute, Pune, Maharashtra",
    consultationFee: 1000,
    bio: "Cardiologist specializing in heart health, prevention, and follow-up care.",
    rating: 4.8,
    availableServices: ["phone", "clinic"],
  },
  {
    name: "Dr. Fatima Khan",
    email: "fatima.khan@medimind.com",
    phone: "+91-9876500103",
    age: 36,
    gender: "female",
    specialization: "Dermatologist",
    qualifications: ["MBBS", "MD Dermatology"],
    experience: 10,
    hospitalName: "MediMind Skin Clinic",
    clinicAddress: "MediMind Skin Clinic, Bengaluru, Karnataka",
    consultationFee: 750,
    bio: "Dermatologist providing medical and preventive skin care.",
    rating: 4.7,
    availableServices: ["phone", "clinic"],
  },
  {
    name: "Moksha Patel",
    email: "moksha@medimind.com",
    phone: "+91-9876500104",
    age: 35,
    gender: "female",
    specialization: "General Physician",
    qualifications: ["MBBS", "MD Internal Medicine"],
    experience: 8,
    hospitalName: "MediMind Care Centre",
    clinicAddress: "MediMind Care Centre, Mumbai, Maharashtra",
    consultationFee: 1250,
    bio: "Demo doctor profile for appointment booking.",
    rating: 4.8,
    availableServices: ["phone", "clinic", "home-visit"],
  },
  {
    name: "Saloni Patel",
    email: "saloni@medimind.com",
    phone: "+91-9876500105",
    age: 34,
    gender: "female",
    specialization: "Dermatologist",
    qualifications: ["MBBS", "MD Dermatology"],
    experience: 7,
    hospitalName: "MediMind Skin Clinic",
    clinicAddress: "MediMind Skin Clinic, Mumbai, Maharashtra",
    consultationFee: 650,
    bio: "Demo dermatologist profile for appointment booking.",
    rating: 4.7,
    availableServices: ["phone", "clinic"],
  },
  {
    name: "Sujal Patel",
    email: "sujal@medimind.com",
    phone: "+91-9876500106",
    age: 37,
    gender: "male",
    specialization: "Cardiologist",
    qualifications: ["MBBS", "MD General Medicine", "DM Cardiology"],
    experience: 10,
    hospitalName: "MediMind Heart Institute",
    clinicAddress: "MediMind Heart Institute, Mumbai, Maharashtra",
    consultationFee: 800,
    bio: "Demo cardiologist profile for appointment booking.",
    rating: 4.8,
    availableServices: ["phone", "clinic"],
  },
];

async function seedDoctors() {
  const mokshaEmail = "moksha@medimind.com";
  const mokshaPassword = process.env.MOKSHA_DOCTOR_PASSWORD;

  try {
    if (!mokshaPassword || mokshaPassword.length < 8) {
      throw new Error("Set MOKSHA_DOCTOR_PASSWORD to a password of at least 8 characters before seeding.");
    }

    await connectDB();

    for (const profile of doctorProfiles) {
      const existing = await User.findOne({ email: profile.email });
      if (existing) {
        if (existing.role !== "doctor") {
          throw new Error(`${profile.email} is already registered as a non-doctor account`);
        }
      }

      const doctorData = {
        ...profile,
        role: "doctor",
        isAvailable: true,
        isVerified: true,
      };

      if (!existing || profile.email === mokshaEmail) {
        const password = profile.email === mokshaEmail
          ? mokshaPassword
          : crypto.randomBytes(24).toString("base64url");
        doctorData.password = await bcrypt.hash(password, 12);
      }

      if (existing) {
        await User.updateOne({ _id: existing._id }, { $set: doctorData });
      } else {
        await User.create(doctorData);
      }
    }

    console.log(`Doctor accounts available for appointment booking: ${doctorProfiles.length}`);
  } catch (error) {
    console.error("Doctor account setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  }
}

seedDoctors();
