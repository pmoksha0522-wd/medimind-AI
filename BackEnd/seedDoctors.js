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
];

async function seedDoctors() {
  const newCredentials = [];

  try {
    await connectDB();

    for (const profile of doctorProfiles) {
      const existing = await User.findOne({ email: profile.email });
      if (existing) {
        if (existing.role !== "doctor") {
          throw new Error(`${profile.email} is already registered as a non-doctor account`);
        }
        continue;
      }

      const password = crypto.randomBytes(15).toString("base64url");
      const hashedPassword = await bcrypt.hash(password, 12);
      await User.create({
        ...profile,
        password: hashedPassword,
        role: "doctor",
        isAvailable: true,
        isVerified: true,
      });
      newCredentials.push({ email: profile.email, password });
    }

    console.log(`Doctor accounts available: ${doctorProfiles.length}`);
    if (newCredentials.length) {
      console.log("New doctor login credentials (save these now):");
      for (const credential of newCredentials) {
        console.log(`${credential.email}  ${credential.password}`);
      }
    } else {
      console.log("No new accounts were created; existing doctor accounts were left unchanged.");
    }
  } catch (error) {
    console.error("Doctor account setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    const mongoose = await import("mongoose");
    await mongoose.default.disconnect();
  }
}

seedDoctors();
