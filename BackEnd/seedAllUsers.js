import mongoose from "mongoose";
import bcryptjs from "bcryptjs";
import dotenv from "dotenv";
import User from "./models/User.js";
import connectDB from "./config/db.js";

dotenv.config();

const seedAllUsers = async () => {
  try {
    await connectDB();

    console.log("🌱 Seeding all users (Patients, Doctors, Admin)...");

    // Clear existing users
    await User.deleteMany({});

    const usersData = [
      // PATIENT ACCOUNTS
      {
        name: "John Doe",
        email: "john@medimind.com",
        password: "password123",
        role: "patient",
        phone: "+91-9876543220",
        age: 28,
        gender: "male",
        address: "123 Main Street, Mumbai, Maharashtra 400001"
      },
      {
        name: "Sarah Smith",
        email: "sarah@medimind.com",
        password: "password123",
        role: "patient",
        phone: "+91-9876543221",
        age: 32,
        gender: "female",
        address: "456 Park Avenue, Bangalore, Karnataka 560001"
      },
      {
        name: "Michael Johnson",
        email: "michael@medimind.com",
        password: "password123",
        role: "patient",
        phone: "+91-9876543222",
        age: 45,
        gender: "male",
        address: "789 Oak Road, Delhi, Delhi 110001"
      },

      // DOCTOR ACCOUNTS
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
        availableServices: ["phone", "clinic", "home-visit"],
        isVerified: true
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
        availableServices: ["phone", "clinic"],
        isVerified: true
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
        availableServices: ["phone", "clinic"],
        isVerified: true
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
        availableServices: ["phone", "clinic", "home-visit"],
        isVerified: true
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
        availableServices: ["clinic"],
        isVerified: true
      },

      // ADMIN ACCOUNT
      {
        name: "Admin User",
        email: "admin@medimind.com",
        password: "password123",
        role: "admin",
        phone: "+91-9999999999",
        age: 35,
        gender: "male",
        address: "Admin Office, Mumbai, Maharashtra 400001",
        isVerified: true
      }
    ];

    const hashedUsers = await Promise.all(
      usersData.map(async (user) => {
        const salt = await bcryptjs.genSalt(10);
        const hashedPassword = await bcryptjs.hash(user.password, salt);
        return {
          ...user,
          password: hashedPassword
        };
      })
    );

    const createdUsers = await User.insertMany(hashedUsers);
    console.log(`✅ Created ${createdUsers.length} users`);

    // Count by role
    const patientCount = createdUsers.filter(u => u.role === "patient").length;
    const doctorCount = createdUsers.filter(u => u.role === "doctor").length;
    const adminCount = createdUsers.filter(u => u.role === "admin").length;

    console.log(`\n📋 User Summary:`);
    console.log(`   👤 Patients: ${patientCount}`);
    console.log(`   👨‍⚕️  Doctors: ${doctorCount}`);
    console.log(`   ⚙️  Admins: ${adminCount}`);

    console.log(`\n🔐 Test Credentials:`);
    console.log(`\n   PATIENT:`);
    console.log(`   Email: john@medimind.com`);
    console.log(`   Password: password123`);
    console.log(`\n   DOCTOR:`);
    console.log(`   Email: rajesh@medimind.com`);
    console.log(`   Password: password123`);
    console.log(`\n   ADMIN:`);
    console.log(`   Email: admin@medimind.com`);
    console.log(`   Password: password123`);

    console.log(`\n🎉 Seeding completed successfully!`);
    process.exit(0);
  } catch (error) {
    console.error("❌ Seeding failed:", error.message);
    process.exit(1);
  }
};

seedAllUsers();
