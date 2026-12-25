import express from "express";
import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import LabBooking from "../models/LabBooking.js";
import MedicalReport from "../models/MedicalReport.js";
import upload from "../config/multer.js";

const router = express.Router();

const TESTS = [
  { id: "cbc", name: "Complete Blood Count (CBC)", category: "Blood", price: 450, preparation: "No fasting required" },
  { id: "glucose-fasting", name: "Fasting Blood Glucose", category: "Blood", price: 180, preparation: "Fast for 8–10 hours" },
  { id: "lipid-profile", name: "Lipid Profile", category: "Blood", price: 650, preparation: "Fast for 9–12 hours" },
  { id: "thyroid-profile", name: "Thyroid Profile (T3, T4, TSH)", category: "Blood", price: 550, preparation: "No fasting required" },
  { id: "hba1c", name: "HbA1c", category: "Blood", price: 500, preparation: "No fasting required" },
  { id: "urine-routine", name: "Urine Routine & Microscopy", category: "Urine", price: 250, preparation: "Bring a clean midstream sample" },
  { id: "liver-function", name: "Liver Function Test", category: "Blood", price: 700, preparation: "Follow clinician or lab instructions" },
  { id: "kidney-function", name: "Kidney Function Test", category: "Blood", price: 650, preparation: "Follow clinician or lab instructions" }
];

router.get("/tests", protect, (req, res) => res.json({ success: true, tests: TESTS }));

router.get("/bookings", protect, allowRoles("patient", "admin"), async (req, res) => {
  try {
    const bookings = await LabBooking.find({ patient: req.user.id }).sort({ scheduledAt: -1 });
    const reportIds = await MedicalReport.find({ patient: req.user.id, labBooking: { $in: bookings.map((item) => item._id) } }).distinct("labBooking");
    const linked = new Set(reportIds.map(String));
    res.json({ success: true, bookings: bookings.map((item) => ({ ...item.toObject(), reportAdded: linked.has(String(item._id)) })) });
  } catch (error) {
    console.error("List lab bookings error:", error);
    res.status(500).json({ success: false, message: "Unable to load lab bookings." });
  }
});

router.post("/bookings", protect, allowRoles("patient"), async (req, res) => {
  try {
    const { testId, collectionType, scheduledAt, notes = "" } = req.body || {};
    const test = TESTS.find((item) => item.id === testId);
    const date = new Date(scheduledAt);
    if (!test) return res.status(400).json({ success: false, message: "Choose a valid test." });
    if (!["lab", "home"].includes(collectionType)) return res.status(400).json({ success: false, message: "Choose lab visit or home collection." });
    if (!scheduledAt || Number.isNaN(date.getTime()) || date <= new Date()) return res.status(400).json({ success: false, message: "Choose a future date and time." });
    if (typeof notes !== "string" || notes.trim().length > 500) return res.status(400).json({ success: false, message: "Notes must be 500 characters or fewer." });

    const booking = await LabBooking.create({ patient: req.user.id, testId: test.id, testName: test.name, price: test.price, collectionType, scheduledAt: date, notes: notes.trim() });
    res.status(201).json({ success: true, message: "Lab test booked.", booking });
  } catch (error) {
    console.error("Create lab booking error:", error);
    res.status(500).json({ success: false, message: "Unable to book this test. Please try again." });
  }
});

router.patch("/bookings/:id/cancel", protect, allowRoles("patient"), async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid booking ID." });
    const booking = await LabBooking.findOne({ _id: req.params.id, patient: req.user.id });
    if (!booking) return res.status(404).json({ success: false, message: "Booking not found." });
    if (booking.status !== "booked" || booking.scheduledAt <= new Date()) return res.status(400).json({ success: false, message: "Only future bookings awaiting collection can be cancelled." });
    booking.status = "cancelled";
    await booking.save();
    res.json({ success: true, message: "Booking cancelled.", booking });
  } catch (error) {
    console.error("Cancel lab booking error:", error);
    res.status(500).json({ success: false, message: "Unable to cancel this booking." });
  }
});

// Patients can attach the result file they received from the lab to their booking.
// It is stored and served through the same authenticated report flow as other reports.
router.post("/bookings/:id/report", protect, allowRoles("patient"), (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) return res.status(400).json({ success: false, message: error.code === "LIMIT_FILE_SIZE" ? "File size must be 10 MB or smaller." : error.message || "Unable to upload lab result." });
    next();
  });
}, async (req, res) => {
  const cleanup = () => { try { if (req.file?.path && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path); } catch { /* keep the response */ } };
  try {
    if (!mongoose.isValidObjectId(req.params.id)) { cleanup(); return res.status(400).json({ success: false, message: "Invalid booking ID." }); }
    const booking = await LabBooking.findOne({ _id: req.params.id, patient: req.user.id });
    if (!booking) { cleanup(); return res.status(404).json({ success: false, message: "Lab booking not found." }); }
    if (booking.status === "cancelled") { cleanup(); return res.status(400).json({ success: false, message: "A cancelled booking cannot have a result." }); }
    if (!req.file) return res.status(400).json({ success: false, message: "Choose a PDF, JPG, or PNG result file." });

    const fd = fs.openSync(req.file.path, "r");
    const header = Buffer.alloc(8);
    const bytesRead = fs.readSync(fd, header, 0, 8, 0);
    fs.closeSync(fd);
    const validSignature = req.file.mimetype === "application/pdf"
      ? header.subarray(0, 4).toString("ascii") === "%PDF"
      : req.file.mimetype === "image/jpeg"
        ? header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
        : req.file.mimetype === "image/png" && bytesRead >= 8 && header.equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (!validSignature) { cleanup(); return res.status(400).json({ success: false, message: "The selected file is not a valid PDF, JPG, or PNG document." }); }
    if (await MedicalReport.exists({ labBooking: booking._id })) { cleanup(); return res.status(409).json({ success: false, message: "A result has already been added for this booking." }); }

    const reportDate = booking.scheduledAt > new Date() ? new Date() : booking.scheduledAt;
    const report = await MedicalReport.create({
      patient: req.user.id,
      title: `${booking.testName} — Lab Result`,
      reportType: "blood-test",
      description: `Result attached to pathology lab booking. Collection: ${booking.collectionType === "home" ? "home collection" : "lab visit"}.`,
      fileName: req.file.originalname,
      fileMimeType: req.file.mimetype,
      fileSize: req.file.size,
      fileUrl: `/uploads/medical-reports/${path.basename(req.file.path)}`,
      reportDate,
      uploadedBy: req.user.id,
      labBooking: booking._id
    });
    booking.status = "ready";
    await booking.save();
    res.status(201).json({ success: true, message: "Lab result added to Medical Reports.", report });
  } catch (error) {
    cleanup();
    console.error("Add lab result error:", error);
    res.status(500).json({ success: false, message: "Unable to add this lab result." });
  }
});

export default router;
