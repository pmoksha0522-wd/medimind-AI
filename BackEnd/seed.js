import mongoose from "mongoose";
import bcryptjs from "bcryptjs";
import dotenv from "dotenv";
import User from "./models/User.js";
import DoctorAvailability from "./models/DoctorAvailability.js";
import connectDB from "./config/db.js";

dotenv.config();

const seedDoctors = async () => {
  try {
    await connectDB();

    console.log("🌱 Seeding test doctors...");

    // Clear existing doctors
    await User.deleteMany({ role: "doctor" });
    await DoctorAvailability.deleteMany({});

    const doctorsData = [
      {
        name: "Dr. Rajesh Kumar",
        email: "rajesh@medimind.com",
        password: "password123",
        role: "doctor",
        phone: "+91-9876543210",
        age: 42,
        gender: "male",
        specialization: "General Physician",
        qualifications: ["MBBS", "MD Internal Medicine"],
        experience: 15,
        clinicAddress: "123 Medical Plaza, Mumbai, Maharashtra 400001",
        consultationFee: 500,
        bio: "Experienced general physician with expertise in internal medicine and preventive healthcare.",
        rating: 4.8,
        isAvailable: true,
        availableServices: ["phone", "clinic", "home-visit"]
      },
      {
        name: "Dr. Priya Sharma",
        email: "priya@medimind.com",
        password: "password123",
        role: "doctor",
        phone: "+91-9876543211",
        age: 38,
        gender: "female",
        specialization: "Cardiologist",
        qualifications: ["MBBS", "MD Cardiology", "DM Cardiology"],
        experience: 12,
        clinicAddress: "456 Heart Care Center, Bangalore, Karnataka 560001",
        consultationFee: 800,
        bio: "Renowned cardiologist specializing in heart diseases and preventive cardiology.",
        rating: 4.9,
        isAvailable: true,
        availableServices: ["phone", "clinic"]
      },
      {
        name: "Dr. Amit Patel",
        email: "amit@medimind.com",
        password: "password123",
        role: "doctor",
        phone: "+91-9876543212",
        age: 35,
        gender: "male",
        specialization: "Dermatologist",
        qualifications: ["MBBS", "MD Dermatology"],
        experience: 8,
        clinicAddress: "789 Skin Clinic, Delhi, Delhi 110001",
        consultationFee: 600,
        bio: "Expert dermatologist providing comprehensive skin care solutions.",
        rating: 4.7,
        isAvailable: true,
        availableServices: ["phone", "clinic"]
      },
      {
        name: "Dr. Anjali Singh",
        email: "anjali@medimind.com",
        password: "password123",
        role: "doctor",
        phone: "+91-9876543213",
        age: 40,
        gender: "female",
        specialization: "Mental Health Specialist",
        qualifications: ["MBBS", "MD Psychiatry"],
        experience: 14,
        clinicAddress: "321 Wellness Center, Pune, Maharashtra 411001",
        consultationFee: 700,
        bio: "Compassionate mental health professional providing therapy and counseling.",
        rating: 4.8,
        isAvailable: true,
        availableServices: ["phone", "clinic", "home-visit"]
      },
      {
        name: "Dr. Vikram Desai",
        email: "vikram@medimind.com",
        password: "password123",
        role: "doctor",
        phone: "+91-9876543214",
        age: 50,
        gender: "male",
        specialization: "Pulmonologist",
        qualifications: ["MBBS", "MD Respiratory Medicine", "DM Pulmonology"],
        experience: 20,
        clinicAddress: "654 Respiratory Care, Hyderabad, Telangana 500001",
        consultationFee: 900,
        bio: "Senior pulmonologist with expertise in respiratory diseases.",
        rating: 4.9,
        isAvailable: true,
        availableServices: ["clinic"]
      }
    ];

    const hashedDoctors = await Promise.all(
      doctorsData.map(async (doctor) => {
        const salt = await bcryptjs.genSalt(10);
        const hashedPassword = await bcryptjs.hash(doctor.password, salt);
        return {
          ...doctor,
          password: hashedPassword
        };
      })
    );

    const createdDoctors = await User.insertMany(hashedDoctors);
    console.log(`✅ Created ${createdDoctors.length} test doctors`);

    // Create availability for each doctor (next 7 days)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (const doctor of createdDoctors) {
      for (let i = 1; i <= 7; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() + i);

        const consultationTypes = doctor.availableServices;

        for (const consultationType of consultationTypes) {
          const timeSlots = [
            { startTime: "09:00", endTime: "09:30", isBooked: false },
            { startTime: "10:00", endTime: "10:30", isBooked: false },
            { startTime: "11:00", endTime: "11:30", isBooked: false },
            { startTime: "14:00", endTime: "14:30", isBooked: false },
            { startTime: "15:00", endTime: "15:30", isBooked: false },
            { startTime: "16:00", endTime: "16:30", isBooked: false }
          ];

          await DoctorAvailability.create({
            doctor: doctor._id,
            date,
            timeSlots,
            consultationType,
            isAvailable: true
          });
        }
      }
    }

    console.log("✅ Created doctor availability slots for next 7 days");

    console.log("🎉 Seeding completed successfully!");
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error.message);
    process.exit(1);
  }
};

seedDoctors();
