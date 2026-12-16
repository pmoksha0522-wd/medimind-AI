import mongoose from "mongoose";
import Symptom from "../models/Symptom.js";
import User from "../models/User.js";
import { generateSymptomAnalysis } from "../services/symptomAnalysisService.js";

const DURATION_OPTIONS = ["Today", "1 day", "2-3 days", "4-7 days", "More than a week"];
const SEVERITY_OPTIONS = ["mild", "moderate", "severe"];
const SOURCE_OPTIONS = ["form", "chatbot"];
const DUPLICATE_WINDOW_MS = 5000;

const generateRecordId = () => {
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SYM-${timestamp}-${random}`;
};

const normalizeDuration = (value) => {
  if (typeof value !== "string") return "";
  const cleaned = value
    .trim()
    .replace(/[–—−]/g, "-")
    .replace(/(\d)\s*-\s*(\d)/g, "$1-$2")
    .replace(/\s+/g, " ");
  const match = DURATION_OPTIONS.find(
    (option) => option.toLowerCase() === cleaned.toLowerCase()
  );
  return match || "";
};

const normalizeSymptoms = (value) => {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const result = [];
  for (const item of value) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
    if (result.length >= 50) break;
  }
  return result;
};

const normalizeRecommendedActions = (value) => {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean)
      .slice(0, 20);
  }
  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }
  return [];
};

const isSameRecordPayload = (existing, data) => {
  const existingSymptoms = (existing.symptoms || []).map((s) => s.toLowerCase()).sort();
  const incomingSymptoms = data.symptoms.map((s) => s.toLowerCase()).sort();
  const sameSymptoms =
    existingSymptoms.length === incomingSymptoms.length &&
    existingSymptoms.every((s, i) => s === incomingSymptoms[i]);

  return (
    sameSymptoms &&
    existing.duration === data.duration &&
    existing.severity === data.severity &&
    (existing.description || "") === data.description &&
    (existing.additionalNotes || "") === data.additionalNotes
  );
};

const handleError = (res, error, fallbackMessage) => {
  console.error(fallbackMessage, error);

  if (error.name === "ValidationError") {
    const firstError = Object.values(error.errors || {})[0];
    return res.status(400).json({
      success: false,
      message: firstError?.message || "Invalid symptom record data"
    });
  }

  if (error.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid record ID"
    });
  }

  if (
    error.name === "MongooseServerSelectionError" ||
    error.name === "MongoNetworkError" ||
    error.name === "MongoServerSelectionError"
  ) {
    return res.status(503).json({
      success: false,
      message: "Database is currently unavailable. Please try again."
    });
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage
  });
};

// Create a new symptom record
export const createSymptom = async (req, res) => {
  try {
    const userId = req.user.id;

    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can save symptom records"
      });
    }

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        success: false,
        message: "Invalid session. Please login again."
      });
    }

    const {
      symptoms,
      description,
      duration,
      severity,
      additionalNotes,
      source,
      aiPrediction,
      aiAnalysis,
      analysis,
      recommendedActions,
      checkerResult
    } = req.body || {};

    if (!Array.isArray(symptoms) || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one symptom must be selected"
      });
    }

    const normalizedSymptoms = normalizeSymptoms(symptoms);
    if (normalizedSymptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one valid symptom is required"
      });
    }

    const normalizedDuration = normalizeDuration(duration);
    if (!normalizedDuration) {
      return res.status(400).json({
        success: false,
        message: `Duration is required and must be one of: ${DURATION_OPTIONS.join(", ")}`
      });
    }

    const normalizedSeverity =
      typeof severity === "string" ? severity.trim().toLowerCase() : "moderate";
    if (!SEVERITY_OPTIONS.includes(normalizedSeverity)) {
      return res.status(400).json({
        success: false,
        message: "Severity must be mild, moderate, or severe"
      });
    }

    const normalizedSource =
      typeof source === "string" ? source.trim().toLowerCase() : "form";
    if (!SOURCE_OPTIONS.includes(normalizedSource)) {
      return res.status(400).json({
        success: false,
        message: "Invalid symptom record source"
      });
    }

    const cleanDescription =
      typeof description === "string" ? description.trim().slice(0, 2000) : "";
    const cleanNotes =
      typeof additionalNotes === "string" ? additionalNotes.trim().slice(0, 2000) : "";

    const rawPrediction =
      (typeof aiPrediction === "string" && aiPrediction) ||
      (typeof aiAnalysis === "string" && aiAnalysis) ||
      (typeof analysis === "string" && analysis) ||
      "";
    const suppliedPrediction = rawPrediction.trim().slice(0, 3000);
    const suppliedActions = normalizeRecommendedActions(recommendedActions);
    const suppliedCheckerResult =
      typeof checkerResult === "string" ? checkerResult.trim().slice(0, 3000) : "";

    const generatedAnalysis = generateSymptomAnalysis({
      symptoms: normalizedSymptoms,
      duration: normalizedDuration,
      severity: normalizedSeverity
    });

    const cleanPrediction =
      suppliedPrediction || generatedAnalysis.aiPrediction.slice(0, 3000);
    const cleanActions =
      suppliedActions.length > 0
        ? suppliedActions
        : generatedAnalysis.recommendedActions;
    const cleanCheckerResult =
      suppliedCheckerResult || generatedAnalysis.checkerResult.slice(0, 3000);

    const patient = await User.findById(userId).select("_id name role");
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient account not found"
      });
    }

    if (patient.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can save symptom records"
      });
    }

    // Guard against rapid duplicate submissions with the same payload
    const recentRecord = await Symptom.findOne({ patient: userId })
      .sort({ createdAt: -1 })
      .lean();

    if (
      recentRecord &&
      Date.now() - new Date(recentRecord.createdAt).getTime() <= DUPLICATE_WINDOW_MS &&
      isSameRecordPayload(recentRecord, {
        symptoms: normalizedSymptoms,
        duration: normalizedDuration,
        severity: normalizedSeverity,
        description: cleanDescription || cleanNotes,
        additionalNotes: cleanNotes
      })
    ) {
      return res.status(200).json({
        success: true,
        message: "Symptom record already saved",
        symptom: recentRecord,
        duplicate: true
      });
    }

    const newSymptom = new Symptom({
      recordId: generateRecordId(),
      patient: userId,
      patientName: patient.name || "",
      symptoms: normalizedSymptoms,
      description: cleanDescription || cleanNotes,
      duration: normalizedDuration,
      severity: normalizedSeverity,
      additionalNotes: cleanNotes,
      source: normalizedSource,
      aiPrediction: cleanPrediction,
      recommendedActions: cleanActions,
      checkerResult: cleanCheckerResult,
      possibleConditions: generatedAnalysis.possibleConditions,
      analysisUrgency: generatedAnalysis.urgency
    });

    await newSymptom.save();

    res.status(201).json({
      success: true,
      message: "Symptom record saved successfully",
      symptom: newSymptom
    });
  } catch (error) {
    return handleError(res, error, "Failed to save symptom record");
  }
};

// Preview a preliminary symptom analysis without saving a record
export const analyzeSymptoms = async (req, res) => {
  try {
    const { symptoms, duration, severity } = req.body || {};

    if (!Array.isArray(symptoms) || symptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Select at least one symptom to analyze"
      });
    }

    const normalizedSymptoms = normalizeSymptoms(symptoms);
    if (normalizedSymptoms.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Select at least one valid symptom to analyze"
      });
    }

    const normalizedDuration = normalizeDuration(duration || "Today");
    if (!normalizedDuration) {
      return res.status(400).json({
        success: false,
        message: `Duration must be one of: ${DURATION_OPTIONS.join(", ")}`
      });
    }

    const normalizedSeverity =
      typeof severity === "string" && severity.trim()
        ? severity.trim().toLowerCase()
        : "moderate";
    if (!SEVERITY_OPTIONS.includes(normalizedSeverity)) {
      return res.status(400).json({
        success: false,
        message: "Severity must be mild, moderate, or severe"
      });
    }

    const analysis = generateSymptomAnalysis({
      symptoms: normalizedSymptoms,
      duration: normalizedDuration,
      severity: normalizedSeverity
    });

    return res.json({
      success: true,
      message: "Preliminary symptom analysis generated",
      analysis: {
        ...analysis,
        symptoms: normalizedSymptoms,
        duration: normalizedDuration,
        severity: normalizedSeverity
      }
    });
  } catch (error) {
    return handleError(res, error, "Failed to analyze symptoms");
  }
};

// Get all symptom records for a patient
export const getPatientSymptoms = async (req, res) => {
  try {
    const userId = req.user.id;

    if (req.user.role !== "patient") {
      return res.status(403).json({
        success: false,
        message: "Only patients can access symptom records"
      });
    }

    const { resolved } = req.query;

    let filter = { patient: userId };

    if (resolved !== undefined) {
      filter.isResolved = resolved === "true";
    }

    const symptoms = await Symptom.find(filter)
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({
      success: true,
      count: symptoms.length,
      symptoms
    });
  } catch (error) {
    return handleError(res, error, "Failed to fetch symptom records");
  }
};

// Get a specific symptom record
export const getSymptomById = async (req, res) => {
  try {
    const { symptomId } = req.params;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(symptomId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid record ID"
      });
    }

    const symptom = await Symptom.findOne({
      _id: symptomId,
      patient: userId
    });

    if (!symptom) {
      return res.status(404).json({
        success: false,
        message: "Symptom record not found"
      });
    }

    res.json({
      success: true,
      symptom
    });
  } catch (error) {
    return handleError(res, error, "Failed to fetch symptom record");
  }
};

// Update a symptom record
export const updateSymptom = async (req, res) => {
  try {
    const { symptomId } = req.params;
    const userId = req.user.id;
    const {
      symptoms,
      description,
      duration,
      severity,
      additionalNotes,
      checkerResult,
      aiPrediction,
      recommendedActions,
      isResolved
    } = req.body || {};

    if (!mongoose.isValidObjectId(symptomId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid record ID"
      });
    }

    const symptom = await Symptom.findOne({
      _id: symptomId,
      patient: userId
    });

    if (!symptom) {
      return res.status(404).json({
        success: false,
        message: "Symptom record not found"
      });
    }

    if (symptoms !== undefined) {
      if (!Array.isArray(symptoms) || symptoms.length === 0) {
        return res.status(400).json({
          success: false,
          message: "At least one valid symptom is required"
        });
      }
      const normalizedSymptoms = normalizeSymptoms(symptoms);
      if (normalizedSymptoms.length === 0) {
        return res.status(400).json({
          success: false,
          message: "At least one valid symptom is required"
        });
      }
      symptom.symptoms = normalizedSymptoms;
    }

    if (description !== undefined) {
      symptom.description = typeof description === "string" ? description.trim().slice(0, 2000) : "";
    }
    if (duration !== undefined) {
      const normalizedDuration = normalizeDuration(duration);
      if (!normalizedDuration) {
        return res.status(400).json({
          success: false,
          message: `Duration must be one of: ${DURATION_OPTIONS.join(", ")}`
        });
      }
      symptom.duration = normalizedDuration;
    }
    if (severity !== undefined) {
      const normalizedSeverity = String(severity).trim().toLowerCase();
      if (!SEVERITY_OPTIONS.includes(normalizedSeverity)) {
        return res.status(400).json({
          success: false,
          message: "Severity must be mild, moderate, or severe"
        });
      }
      symptom.severity = normalizedSeverity;
    }
    if (additionalNotes !== undefined) {
      symptom.additionalNotes =
        typeof additionalNotes === "string" ? additionalNotes.trim().slice(0, 2000) : "";
    }
    if (checkerResult !== undefined) {
      symptom.checkerResult = typeof checkerResult === "string" ? checkerResult.trim() : "";
    }
    if (aiPrediction !== undefined) {
      symptom.aiPrediction = typeof aiPrediction === "string" ? aiPrediction.trim() : "";
    }
    if (recommendedActions !== undefined) {
      symptom.recommendedActions = normalizeRecommendedActions(recommendedActions);
    }

    const clinicalChanged =
      symptoms !== undefined ||
      duration !== undefined ||
      severity !== undefined ||
      description !== undefined ||
      additionalNotes !== undefined;

    if (
      clinicalChanged &&
      aiPrediction === undefined &&
      recommendedActions === undefined
    ) {
      const generated = generateSymptomAnalysis({
        symptoms: symptom.symptoms,
        duration: symptom.duration,
        severity: symptom.severity
      });
      symptom.aiPrediction = generated.aiPrediction;
      symptom.recommendedActions = generated.recommendedActions;
      symptom.checkerResult = generated.checkerResult;
      symptom.possibleConditions = generated.possibleConditions;
      symptom.analysisUrgency = generated.urgency;
    }

    if (isResolved !== undefined) {
      symptom.isResolved = Boolean(isResolved);
      if (symptom.isResolved && !symptom.resolvedAt) {
        symptom.resolvedAt = new Date();
      } else if (!symptom.isResolved) {
        symptom.resolvedAt = null;
      }
    }

    await symptom.save();

    res.json({
      success: true,
      message: "Symptom record updated successfully",
      symptom
    });
  } catch (error) {
    return handleError(res, error, "Failed to update symptom record");
  }
};

// Delete a symptom record
export const deleteSymptom = async (req, res) => {
  try {
    const { symptomId } = req.params;
    const userId = req.user.id;

    if (!mongoose.isValidObjectId(symptomId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid record ID"
      });
    }

    const symptom = await Symptom.findOneAndDelete({
      _id: symptomId,
      patient: userId
    });

    if (!symptom) {
      return res.status(404).json({
        success: false,
        message: "Symptom record not found"
      });
    }

    res.json({
      success: true,
      message: "Symptom record deleted successfully"
    });
  } catch (error) {
    return handleError(res, error, "Failed to delete symptom record");
  }
};

// Get symptom statistics for a patient
export const getSymptomStats = async (req, res) => {
  try {
    const userId = req.user.id;

    const totalSymptoms = await Symptom.countDocuments({ patient: userId });
    const resolvedSymptoms = await Symptom.countDocuments({
      patient: userId,
      isResolved: true
    });
    const unResolvedSymptoms = await Symptom.countDocuments({
      patient: userId,
      isResolved: false
    });

    const commonSymptoms = await Symptom.aggregate([
      { $match: { patient: new mongoose.Types.ObjectId(userId) } },
      { $unwind: "$symptoms" },
      { $group: { _id: "$symptoms", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const recentSymptoms = await Symptom.find({ patient: userId })
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({
      success: true,
      stats: {
        totalSymptoms,
        resolvedSymptoms,
        unResolvedSymptoms,
        commonSymptoms,
        recentSymptoms
      }
    });
  } catch (error) {
    return handleError(res, error, "Failed to fetch symptom statistics");
  }
};
