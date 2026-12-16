
import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    // Ensure the database-level unique slot constraint exists before requests
    // can create appointments (also when NODE_ENV disables autoIndex).
    await Appointment.createIndexes();
    console.log("MongoDB Connected Successfully");
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

export default connectDB;
