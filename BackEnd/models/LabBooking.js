import mongoose from "mongoose";

const labBookingSchema = new mongoose.Schema({
  patient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  testId: { type: String, required: true, trim: true },
  testName: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  collectionType: { type: String, enum: ["lab", "home"], required: true },
  scheduledAt: { type: Date, required: true },
  status: { type: String, enum: ["booked", "sample-collected", "processing", "ready", "cancelled"], default: "booked" },
  notes: { type: String, maxlength: 500, default: "" }
}, { timestamps: true });

labBookingSchema.index({ patient: 1, scheduledAt: -1 });

export default mongoose.models.LabBooking || mongoose.model("LabBooking", labBookingSchema);
