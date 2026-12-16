import mongoose from "mongoose";
import Prediction from "../models/Prediction.js";

const ASSESSMENT_TYPES = ["general", "diabetes", "heart", "bmi"];
const GENDERS = ["male", "female", "other", "prefer-not-to-say"];
const YES_NO = ["yes", "no"];
const ACTIVITY_LEVELS = ["low", "moderate", "high"];

const ASSESSMENT_NAMES = {
  general: "General Health Assessment",
  diabetes: "Diabetes Risk Assessment",
  heart: "Heart Disease Risk Assessment",
  bmi: "BMI & Weight Analysis"
};

const REQUIRED_NUMBERS = [
  ["age", "Age", 1, 120],
  ["systolic", "Systolic blood pressure", 50, 300],
  ["diastolic", "Diastolic blood pressure", 30, 200],
  ["glucose", "Blood glucose", 20, 1000],
  ["cholesterol", "Cholesterol", 50, 1000],
  ["heartRate", "Heart rate", 20, 250]
];

const toNumber = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

const getBmiCategory = (bmi) => {
  if (bmi === null) return "Not calculated";
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal weight";
  if (bmi < 30) return "Overweight";
  return "Obesity range";
};

const calculateRisk = ({ assessmentType, inputs, bmi }) => {
  let score = 0;
  const {
    age,
    systolic,
    diastolic,
    glucose,
    cholesterol,
    smoking,
    activity,
    sleep,
    familyDiabetes,
    familyHeartDisease
  } = inputs;

  if (age >= 60) score += 15;
  else if (age >= 45) score += 10;
  else if (age >= 35) score += 5;

  if (bmi !== null) {
    if (bmi >= 30) score += 15;
    else if (bmi >= 25) score += 8;
    else if (bmi < 18.5) score += 5;
  }

  if (systolic >= 180 || diastolic >= 120) score += 25;
  else if (systolic >= 140 || diastolic >= 90) score += 15;
  else if (systolic >= 130 || diastolic >= 80) score += 8;

  if (glucose >= 200) score += 20;
  else if (glucose >= 126) score += 15;
  else if (glucose >= 100) score += 7;

  if (cholesterol >= 240) score += 15;
  else if (cholesterol >= 200) score += 8;

  if (smoking === "yes") score += 12;
  if (activity === "low") score += 8;
  if (sleep < 6) score += 5;
  if (familyDiabetes === "yes") score += 5;
  if (familyHeartDisease === "yes") score += 5;

  if (assessmentType === "diabetes") {
    score = Math.min(
      100,
      score + (glucose >= 126 ? 10 : 0) + (familyDiabetes === "yes" ? 5 : 0)
    );
  }

  if (assessmentType === "heart") {
    score = Math.min(
      100,
      score + (cholesterol >= 200 ? 8 : 0) + (smoking === "yes" ? 5 : 0)
    );
  }

  return Math.min(100, score);
};

const getRiskLevel = (score) => {
  if (score < 30) return "Low";
  if (score < 60) return "Moderate";
  return "High";
};

const getRecommendations = ({ score, inputs, bmi }) => {
  const recommendations = [];
  const {
    systolic,
    diastolic,
    glucose,
    cholesterol,
    smoking,
    activity,
    sleep
  } = inputs;

  if (bmi !== null && bmi >= 25) {
    recommendations.push(
      "Discuss a healthy weight management plan with a healthcare professional."
    );
  }

  if (systolic >= 130 || diastolic >= 80) {
    recommendations.push(
      "Your blood pressure reading deserves attention. Recheck it and discuss it with a healthcare professional."
    );
  }

  if (glucose >= 100) {
    recommendations.push(
      "Consider discussing your glucose result and whether further testing is appropriate."
    );
  }

  if (cholesterol >= 200) {
    recommendations.push(
      "Discuss your cholesterol result and a suitable heart-healthy lifestyle plan with your doctor."
    );
  }

  if (smoking === "yes") {
    recommendations.push("Consider professional support to help you stop smoking.");
  }

  if (activity === "low") {
    recommendations.push(
      "If medically suitable, gradually increase regular physical activity."
    );
  }

  if (sleep < 7) {
    recommendations.push(
      "Try to maintain a regular sleep schedule and aim for sufficient sleep."
    );
  }

  if (score >= 60) {
    recommendations.push(
      "Arrange a medical consultation to review your assessment results."
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      "Continue healthy habits and routine preventive health checkups."
    );
  }

  return recommendations;
};

const serializePrediction = (prediction) => {
  const doc = prediction.toObject ? prediction.toObject() : prediction;
  return {
    _id: doc._id,
    id: doc._id.toString(),
    name: doc.name || "",
    age: doc.age,
    gender: doc.gender,
    type: doc.assessmentType,
    assessmentType: doc.assessmentType,
    assessmentName: ASSESSMENT_NAMES[doc.assessmentType] || "Health Assessment",
    score: doc.score,
    risk: doc.risk,
    bmi: doc.bmi ?? "N/A",
    bmiCategory: doc.bmiCategory || "Not calculated",
    recommendations: doc.recommendations || [],
    readings: doc.readings || {},
    inputs: doc.inputs || {},
    summary: doc.summary || "",
    date: doc.createdAt,
    createdAt: doc.createdAt
  };
};

export const createPrediction = async (req, res) => {
  try {
    const body = req.body || {};
    const assessmentType = body.assessmentType ?? body.type ?? "general";

    if (!ASSESSMENT_TYPES.includes(assessmentType)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid assessment type."
      });
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 120) {
      return res.status(400).json({
        success: false,
        message: "Full name is required and must be 120 characters or fewer."
      });
    }

    const gender = typeof body.gender === "string" ? body.gender.trim() : "";
    if (!GENDERS.includes(gender)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid gender option."
      });
    }

    const parsed = {};
    for (const [key, label, min, max] of REQUIRED_NUMBERS) {
      const value = toNumber(body[key]);
      if (value === null || Number.isNaN(value) || value < min || value > max) {
        return res.status(400).json({
          success: false,
          message: `${label} must be between ${min} and ${max}.`
        });
      }
      parsed[key] = value;
    }

    if (parsed.systolic <= parsed.diastolic) {
      return res.status(400).json({
        success: false,
        message: "Systolic pressure must be higher than diastolic pressure."
      });
    }

    let height = null;
    if (body.height !== "" && body.height !== null && body.height !== undefined) {
      height = toNumber(body.height);
      if (height === null || Number.isNaN(height) || height < 50 || height > 250) {
        return res.status(400).json({
          success: false,
          message: "Height must be between 50 and 250 cm (optional field)."
        });
      }
    }

    let weight = null;
    if (body.weight !== "" && body.weight !== null && body.weight !== undefined) {
      weight = toNumber(body.weight);
      if (weight === null || Number.isNaN(weight) || weight < 2 || weight > 400) {
        return res.status(400).json({
          success: false,
          message: "Weight must be between 2 and 400 kg (optional field)."
        });
      }
    }

    const sleepRaw = toNumber(body.sleep);
    const sleep = sleepRaw === null ? 7 : sleepRaw;
    if (Number.isNaN(sleep) || sleep < 0 || sleep > 24) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid sleep duration between 0 and 24 hours."
      });
    }

    const waterRaw = toNumber(body.water);
    const water = waterRaw === null ? 2 : waterRaw;
    if (Number.isNaN(water) || water < 0 || water > 20) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid daily water intake between 0 and 20 litres."
      });
    }

    const smoking = body.smoking ?? "no";
    if (!YES_NO.includes(smoking)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid smoking option."
      });
    }

    const activity = body.activity ?? "moderate";
    if (!ACTIVITY_LEVELS.includes(activity)) {
      return res.status(400).json({
        success: false,
        message: "Select a valid physical activity level."
      });
    }

    const familyDiabetes = body.familyDiabetes ?? "no";
    const familyHeartDisease = body.familyHeartDisease ?? "no";
    if (!YES_NO.includes(familyDiabetes) || !YES_NO.includes(familyHeartDisease)) {
      return res.status(400).json({
        success: false,
        message: "Select valid family history options."
      });
    }

    let bmi = null;
    if (height !== null && weight !== null) {
      const heightMeters = height / 100;
      bmi = Number((weight / (heightMeters * heightMeters)).toFixed(1));
    }
    const bmiCategory = getBmiCategory(bmi);

    const inputs = {
      age: parsed.age,
      height,
      weight,
      systolic: parsed.systolic,
      diastolic: parsed.diastolic,
      glucose: parsed.glucose,
      cholesterol: parsed.cholesterol,
      heartRate: parsed.heartRate,
      smoking,
      activity,
      sleep,
      water,
      familyDiabetes,
      familyHeartDisease
    };

    const score = calculateRisk({ assessmentType, inputs, bmi });
    const risk = getRiskLevel(score);
    const recommendations = getRecommendations({ score, inputs, bmi });
    const summary = `Your educational screening estimate is ${risk.toLowerCase()} (${score}/100) for ${ASSESSMENT_NAMES[assessmentType]}.`;

    const prediction = await Prediction.create({
      patient: req.user.id,
      assessmentType,
      name,
      age: parsed.age,
      gender,
      inputs,
      bmi,
      bmiCategory,
      readings: {
        bloodPressure: `${parsed.systolic}/${parsed.diastolic}`,
        glucose: parsed.glucose,
        cholesterol: parsed.cholesterol,
        heartRate: parsed.heartRate
      },
      score,
      risk,
      summary,
      recommendations
    });

    const serialized = serializePrediction(prediction);

    return res.status(201).json({
      success: true,
      message: "Health assessment generated successfully.",
      prediction: serialized,
      result: summary,
      riskLevel: risk,
      recommendations
    });
  } catch (error) {
    console.error("Create prediction error:", error);
    if (error?.name === "ValidationError") {
      const firstError = Object.values(error.errors || {})[0];
      return res.status(400).json({
        success: false,
        message: firstError?.message || "Invalid assessment data."
      });
    }
    return res.status(500).json({
      success: false,
      message: "Unable to generate health assessment. Please try again."
    });
  }
};

export const getPredictions = async (req, res) => {
  try {
    const filter = { patient: req.user.id };
    const { type } = req.query;
    if (type) {
      if (!ASSESSMENT_TYPES.includes(type)) {
        return res.status(400).json({
          success: false,
          message: "Invalid assessment type filter."
        });
      }
      filter.assessmentType = type;
    }

    const predictions = await Prediction.find(filter)
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      count: predictions.length,
      predictions: predictions.map(serializePrediction)
    });
  } catch (error) {
    console.error("Get predictions error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load assessment history. Please try again."
    });
  }
};

export const getPredictionById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID."
      });
    }

    const prediction = await Prediction.findOne({
      _id: req.params.id,
      patient: req.user.id
    }).lean();

    if (!prediction) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found."
      });
    }

    return res.status(200).json({
      success: true,
      prediction: serializePrediction(prediction)
    });
  } catch (error) {
    console.error("Get prediction error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load assessment. Please try again."
    });
  }
};

export const deletePrediction = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assessment ID."
      });
    }

    const deleted = await Prediction.findOneAndDelete({
      _id: req.params.id,
      patient: req.user.id
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Assessment not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Assessment deleted successfully."
    });
  } catch (error) {
    console.error("Delete prediction error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete assessment. Please try again."
    });
  }
};
