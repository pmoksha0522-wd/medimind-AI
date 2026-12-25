import express from "express";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";

import { protect } from "../middleware/authMiddleware.js";
import upload from "../config/multer.js";
import MedicalReport from "../models/MedicalReport.js";
import Appointment from "../models/Appointment.js";

const router = express.Router();

const uploadDir = path.join(process.cwd(), "uploads", "medical-reports");
const ALLOWED_TYPES = [
  "blood-test",
  "x-ray",
  "mri",
  "ct-scan",
  "prescription",
  "other"
];

const safeUnlink = (filePath) => {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    // Cleanup failures should not mask the API response.
  }
};

const isValidDateValue = (value) => {
  if (typeof value !== "string" && !(value instanceof Date)) return false;
  if (typeof value === "string" && value.trim() === "") return false;
  const date = new Date(value);
  return !Number.isNaN(date.getTime());
};

const getFileNameFromUrl = (fileUrl) => {
  if (!fileUrl || typeof fileUrl !== "string") return "";
  return path.basename(fileUrl.split("?")[0]);
};

const verifyFileSignature = (file) => {
  try {
    const fd = fs.openSync(file.path, "r");
    const header = Buffer.alloc(8);
    const bytesRead = fs.readSync(fd, header, 0, 8, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;

    if (file.mimetype === "application/pdf") {
      return header.subarray(0, 4).toString("ascii") === "%PDF";
    }
    if (file.mimetype === "image/jpeg") {
      return (
        header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
      );
    }
    if (file.mimetype === "image/png") {
      return (
        bytesRead >= 8 &&
        header[0] === 0x89 &&
        header[1] === 0x50 &&
        header[2] === 0x4e &&
        header[3] === 0x47 &&
        header[4] === 0x0d &&
        header[5] === 0x0a &&
        header[6] === 0x1a &&
        header[7] === 0x0a
      );
    }
    return false;
  } catch {
    return false;
  }
};

const validateReportDate = (value) => {
  if (!isValidDateValue(value)) return null;
  const date = new Date(value);
  const now = new Date();
  if (date.getTime() > now.getTime() + 24 * 60 * 60 * 1000) return "future";
  return date;
};

const getReportAccessQuery = async (user) => {
  if (user.role !== "doctor") return { patient: user.id };
  const patientIds = await Appointment.distinct("patient", { doctor: user.id });
  return { patient: { $in: patientIds } };
};

const canDoctorAccessReport = async (user, report) => {
  if (user.role !== "doctor") return String(report.patient) === String(user.id);
  return Boolean(await Appointment.exists({ doctor: user.id, patient: report.patient }));
};

// GET: All reports belonging to logged-in user
router.get("/", protect, async (req, res) => {
  try {
    const reports = await MedicalReport.find(await getReportAccessQuery(req.user))
      .populate("patient", "name email")
      .sort({ reportDate: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: reports.length,
      reports
    });
  } catch (error) {
    console.error("Get reports error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load medical reports. Please try again."
    });
  }
});

// POST: Upload new report
router.post(
  "/",
  protect,
  (req, res, next) => {
    upload.single("file")(req, res, (error) => {
      if (error) {
        const message =
          error.code === "LIMIT_FILE_SIZE"
            ? "File size must be 10 MB or smaller."
            : error.message || "Unable to upload report file.";
        return res.status(400).json({
          success: false,
          message
        });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select a report file."
        });
      }

      const { title, reportType, description, reportDate } = req.body || {};

      const cleanTitle = typeof title === "string" ? title.trim() : "";
      if (!cleanTitle || cleanTitle.length > 120) {
        safeUnlink(req.file.path);
        return res.status(400).json({
          success: false,
          message: "Report title is required and must be 120 characters or fewer."
        });
      }

      if (!ALLOWED_TYPES.includes(reportType)) {
        safeUnlink(req.file.path);
        return res.status(400).json({
          success: false,
          message: "Select a valid report type."
        });
      }

      const cleanDescription =
        typeof description === "string" ? description.trim() : "";
      if (cleanDescription.length > 1000) {
        safeUnlink(req.file.path);
        return res.status(400).json({
          success: false,
          message: "Description must be 1000 characters or fewer."
        });
      }

      if (!verifyFileSignature(req.file)) {
        safeUnlink(req.file.path);
        return res.status(400).json({
          success: false,
          message: "The selected file is not a valid PDF, JPG, or PNG document."
        });
      }

      let parsedReportDate = new Date();
      if (reportDate !== undefined && reportDate !== null && reportDate !== "") {
        const validated = validateReportDate(reportDate);
        if (!validated) {
          safeUnlink(req.file.path);
          return res.status(400).json({
            success: false,
            message: "Enter a valid report date."
          });
        }
        if (validated === "future") {
          safeUnlink(req.file.path);
          return res.status(400).json({
            success: false,
            message: "Report date cannot be in the future."
          });
        }
        parsedReportDate = validated;
      }

      const report = await MedicalReport.create({
        patient: req.user.id,
        title: cleanTitle,
        reportType,
        description: cleanDescription,
        fileName: req.file.originalname,
        fileMimeType: req.file.mimetype,
        fileSize: req.file.size,
        fileUrl: `/uploads/medical-reports/${req.file.filename}`,
        reportDate: parsedReportDate,
        uploadedBy: req.user.id
      });

      res.status(201).json({
        success: true,
        message: "Medical report uploaded successfully.",
        report
      });
    } catch (error) {
      if (req.file) safeUnlink(req.file.path);
      console.error("Upload report error:", error);
      if (error?.name === "ValidationError") {
        const firstError = Object.values(error.errors || {})[0];
        return res.status(400).json({
          success: false,
          message: firstError?.message || "Invalid report data."
        });
      }
      res.status(500).json({
        success: false,
        message: "Unable to upload medical report. Please try again."
      });
    }
  }
);

// GET: Secure report file preview/download
router.get("/:id/file", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID."
      });
    }

    const report = await MedicalReport.findById(req.params.id);

    if (!report || !(await canDoctorAccessReport(req.user, report))) {
      return res.status(404).json({
        success: false,
        message: "Report not found."
      });
    }

    const filename = getFileNameFromUrl(report.fileUrl);
    const filePath = filename ? path.join(uploadDir, filename) : "";

    if (!filePath || !fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "Report file not found."
      });
    }

    res.sendFile(filePath);
  } catch (error) {
    console.error("Get report file error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to open report file. Please try again."
    });
  }
});

// PUT: Update report details
router.put("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID."
      });
    }

    const { title, reportType, description, reportDate, observations } = req.body || {};

    const report = await MedicalReport.findById(req.params.id);

    if (!report || !(await canDoctorAccessReport(req.user, report))) {
      return res.status(404).json({
        success: false,
        message: "Report not found."
      });
    }

    if (observations !== undefined) {
      if (req.user.role !== "doctor") {
        return res.status(403).json({ success: false, message: "Only the assigned doctor can add observations." });
      }
      const cleanObservations = typeof observations === "string" ? observations.trim() : "";
      if (!cleanObservations || cleanObservations.length > 2000) {
        return res.status(400).json({ success: false, message: "Observations must be between 1 and 2000 characters." });
      }
      report.observations = cleanObservations;
      await report.save();
      return res.json({ success: true, message: "Observations saved.", report });
    }

    if (title !== undefined) {
      const cleanTitle = typeof title === "string" ? title.trim() : "";
      if (!cleanTitle || cleanTitle.length > 120) {
        return res.status(400).json({
          success: false,
          message: "Report title is required and must be 120 characters or fewer."
        });
      }
      report.title = cleanTitle;
    }

    if (reportType !== undefined) {
      if (!ALLOWED_TYPES.includes(reportType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid report type."
        });
      }
      report.reportType = reportType;
    }

    if (description !== undefined) {
      const cleanDescription =
        typeof description === "string" ? description.trim() : "";
      if (cleanDescription.length > 1000) {
        return res.status(400).json({
          success: false,
          message: "Description must be 1000 characters or fewer."
        });
      }
      report.description = cleanDescription;
    }

    if (reportDate !== undefined && reportDate !== null && reportDate !== "") {
      const validated = validateReportDate(reportDate);
      if (!validated) {
        return res.status(400).json({
          success: false,
          message: "Enter a valid report date."
        });
      }
      if (validated === "future") {
        return res.status(400).json({
          success: false,
          message: "Report date cannot be in the future."
        });
      }
      report.reportDate = validated;
    }

    await report.save();

    res.json({
      success: true,
      message: "Report updated successfully.",
      report
    });
  } catch (error) {
    console.error("Update report error:", error);
    if (error?.name === "ValidationError") {
      const firstError = Object.values(error.errors || {})[0];
      return res.status(400).json({
        success: false,
        message: firstError?.message || "Invalid report data."
      });
    }
    res.status(500).json({
      success: false,
      message: "Unable to update report. Please try again."
    });
  }
});

// DELETE: Delete report and its file
router.delete("/:id", protect, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report ID."
      });
    }

    const report = await MedicalReport.findOne({
      _id: req.params.id,
      patient: req.user.id
    });

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Report not found."
      });
    }

    const filename = getFileNameFromUrl(report.fileUrl);
    const filePath = filename ? path.join(uploadDir, filename) : "";
    if (filePath) safeUnlink(filePath);

    await report.deleteOne();

    res.json({
      success: true,
      message: "Report deleted successfully."
    });
  } catch (error) {
    console.error("Delete report error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to delete report. Please try again."
    });
  }
});

export default router;
