
import express from "express";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";

import { protect } from "../middleware/authMiddleware.js";
import upload from "../config/multer.js";
import MedicalReport from "../models/MedicalReport.js";

const router = express.Router();

const uploadDir = path.join(
  process.cwd(),
  "uploads",
  "medical-reports"
);

// GET: All reports belonging to logged-in patient
router.get("/", protect, async (req, res) => {
  try {
    const reports = await MedicalReport.find({
      patient: req.user.id
    }).sort({ reportDate: -1 });

    res.status(200).json({
      success: true,
      count: reports.length,
      reports
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// POST: Upload new report
router.post("/", protect, (req, res, next) => {
  upload.single("file")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a report file."
      });
    }

    const { title, reportType, description, reportDate } = req.body;

    const allowedTypes = [
      "blood-test",
      "x-ray",
      "mri",
      "ct-scan",
      "prescription",
      "other"
    ];

    if (!title || !allowedTypes.includes(reportType)) {
      fs.unlinkSync(req.file.path);

      return res.status(400).json({
        success: false,
        message: "Valid title and report type are required."
      });
    }

    const report = await MedicalReport.create({
      patient: req.user.id,
      title,
      reportType,
      description: description || "",
      fileName: req.file.originalname,
      fileUrl: `/uploads/medical-reports/${req.file.filename}`,
      reportDate: reportDate ? new Date(reportDate) : new Date(),
      uploadedBy: req.user.id
    });

    res.status(201).json({
      success: true,
      message: "Medical report uploaded successfully.",
      report
    });
  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// GET: Secure report file preview/download
router.get("/:id/file", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid report ID." });
    }

    const report = await MedicalReport.findOne({
      _id: req.params.id,
      patient: req.user.id
    });

    if (!report) {
      return res.status(404).json({ message: "Report not found." });
    }

    const filePath = path.join(
      process.cwd(),
      report.fileUrl.replace(/^\/+/, "")
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Report file not found." });
    }

    res.sendFile(filePath);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT: Update report details
router.put("/:id", protect, async (req, res) => {
  try {
    const { title, reportType, description, reportDate } = req.body;

    const report = await MedicalReport.findOne({
      _id: req.params.id,
      patient: req.user.id
    });

    if (!report) {
      return res.status(404).json({ message: "Report not found." });
    }

    const allowedTypes = [
      "blood-test", "x-ray", "mri",
      "ct-scan", "prescription", "other"
    ];

    if (reportType && !allowedTypes.includes(reportType)) {
      return res.status(400).json({ message: "Invalid report type." });
    }

    if (title !== undefined) report.title = title;
    if (reportType !== undefined) report.reportType = reportType;
    if (description !== undefined) report.description = description;
    if (reportDate !== undefined) report.reportDate = new Date(reportDate);

    await report.save();

    res.json({
      success: true,
      message: "Report updated successfully.",
      report
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// DELETE: Delete report and its file
router.delete("/:id", protect, async (req, res) => {
  try {
    const report = await MedicalReport.findOne({
      _id: req.params.id,
      patient: req.user.id
    });

    if (!report) {
      return res.status(404).json({ message: "Report not found." });
    }

    const filePath = path.join(
      process.cwd(),
      report.fileUrl.replace(/^\/+/, "")
    );

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await report.deleteOne();

    res.json({
      success: true,
      message: "Report deleted successfully."
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
