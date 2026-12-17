
import mongoose from "mongoose";
<<<<<<< HEAD
import Appointment from "../models/Appointment.js";
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
<<<<<<< HEAD
    // Ensure the database-level unique slot constraint exists before requests
    // can create appointments (also when NODE_ENV disables autoIndex).
    await Appointment.createIndexes();
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    console.log("MongoDB Connected Successfully");
  } catch (error) {
    console.error("MongoDB Connection Error:", error.message);
    process.exit(1);
  }
};

export default connectDB;
