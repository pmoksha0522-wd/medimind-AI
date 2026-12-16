import mongoose from "mongoose";
import User from "../models/User.js";
import Prediction from "../models/Prediction.js";
import Symptom from "../models/Symptom.js";
import Reminder from "../models/Reminder.js";
import MedicalReport from "../models/MedicalReport.js";
import HealthAnalysis from "../models/HealthAnalysis.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ASSESSMENT_NAMES = {
  general: "General Health Assessment",
  diabetes: "Diabetes Risk Assessment",
  heart: "Heart Disease Risk Assessment",
  bmi: "BMI & Weight Analysis"
};
const REPORT_TYPE_LABELS = {
  "blood-test": "Blood Test",
  "x-ray": "X-Ray",
  mri: "MRI Scan",
  "ct-scan": "CT Scan",
  prescription: "Prescription",
  other: "Other"
};

const pad = (value) => String(value).padStart(2, "0");
const round1 = (value) => Math.round(Number(value) * 10) / 10;

const getTodayString = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const addDaysToDateString = (dateString, days) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
    date.getUTCDate()
  )}`;
};

const isValidDateString = (value) => {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  if (year < 1900 || year > 2100) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

const resolveRange = (query) => {
  const rawTo = typeof query?.to === "string" ? query.to.trim() : "";
  const rawFrom = typeof query?.from === "string" ? query.from.trim() : "";
  const to = rawTo || getTodayString();
  const from = rawFrom || addDaysToDateString(to, -29);

  if (!isValidDateString(from)) {
    return { error: "Invalid start date. Use YYYY-MM-DD format." };
  }
  if (!isValidDateString(to)) {
    return { error: "Invalid end date. Use YYYY-MM-DD format." };
  }
  if (from > to) {
    return { error: "Start date must be on or before end date." };
  }

  return {
    from,
    to,
    startDate: new Date(`${from}T00:00:00.000Z`),
    endDate: new Date(`${to}T23:59:59.999Z`)
  };
};

const computeAge = (dateOfBirth) => {
  if (!isValidDateString(dateOfBirth)) return null;
  const [year, month, day] = dateOfBirth.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - year;
  const monthDiff = now.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 ? age : null;
};

const toDateKey = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
};

const serializeAnalysis = (analysis) => {
  const doc = analysis.toObject ? analysis.toObject() : analysis;
  return {
    _id: doc._id,
    id: doc._id.toString(),
    periodStart: doc.periodStart,
    periodEnd: doc.periodEnd,
    generatedAt: doc.generatedAt,
    createdAt: doc.createdAt,
    metrics: doc.metrics || {},
    summary: doc.summary || {},
    insights: doc.insights || [],
    recommendations: doc.recommendations || []
  };
};

const buildInsights = ({ profile, prediction, symptoms, reminders, reports }) => {
  const insights = [];

  if (prediction.latest) {
    const { score, risk, assessmentType } = prediction.latest;
    const assessmentName =
      ASSESSMENT_NAMES[assessmentType] || "Health Assessment";
    if (risk === "High") {
      insights.push({
        title: "Latest health assessment indicates high risk",
        description: `Your most recent ${assessmentName} score is ${score}/100 (High). Please arrange a consultation with a qualified healthcare professional.`,
        tone: "danger"
      });
    } else if (risk === "Moderate") {
      insights.push({
        title: "Latest health assessment indicates moderate risk",
        description: `Your most recent ${assessmentName} score is ${score}/100 (Moderate). Review the recommendations and consider discussing them with a doctor.`,
        tone: "warning"
      });
    } else {
      insights.push({
        title: "Latest health assessment is in the low-risk range",
        description: `Your most recent ${assessmentName} score is ${score}/100 (Low). Continue healthy habits and routine preventive checkups.`,
        tone: "positive"
      });
    }
  } else {
    insights.push({
      title: "No health assessment recorded in this period",
      description:
        "Complete an AI health assessment to add risk information to your health analysis.",
      tone: "neutral"
    });
  }

  if (symptoms.total > 0) {
    const topSymptoms = symptoms.commonSymptoms
      .slice(0, 3)
      .map((item) => item.symptom)
      .join(", ");
    if (symptoms.severeCount > 0) {
      insights.push({
        title: "Severe symptom records need attention",
        description: `${symptoms.total} symptom record(s) were logged in this period, including ${symptoms.severeCount} marked severe. Reported symptoms include: ${topSymptoms}. Seek medical care for severe or worsening symptoms.`,
        tone: "warning"
      });
    } else {
      insights.push({
        title: "Symptom records logged in this period",
        description: `${symptoms.total} symptom record(s) were logged, with ${symptoms.unresolvedCount} currently unresolved. Most frequently reported: ${topSymptoms}.`,
        tone: "neutral"
      });
    }
    if (symptoms.latest?.analysis) {
      insights.push({
        title: "Latest symptom analysis",
        description: `${symptoms.latest.symptoms.join(", ")} — ${symptoms.latest.analysis}`,
        tone: "neutral"
      });
    }
  } else {
    insights.push({
      title: "No symptoms logged in this period",
      description:
        "Use the Symptom Checker whenever you experience symptoms to build a clearer history.",
      tone: "neutral"
    });
  }

  if (reminders.totalLogged > 0) {
    const rate = reminders.adherenceRate;
    if (rate >= 90) {
      insights.push({
        title: "Medication adherence looks strong",
        description: `You marked ${rate}% of logged doses as taken (${reminders.doses.taken} taken, ${reminders.doses.missed} missed, ${reminders.doses.skipped} skipped) in this period.`,
        tone: "positive"
      });
    } else if (rate >= 70) {
      insights.push({
        title: "Medication adherence could improve",
        description: `You marked ${rate}% of logged doses as taken in this period (${reminders.doses.missed} missed, ${reminders.doses.skipped} skipped).`,
        tone: "warning"
      });
    } else {
      insights.push({
        title: "Several doses were missed or skipped",
        description: `Only ${rate}% of logged doses were marked as taken in this period. Follow your prescribed schedule and discuss any barriers with your doctor or pharmacist.`,
        tone: "danger"
      });
    }
  } else if (reminders.totalMedicines > 0) {
    insights.push({
      title: "No dose outcomes logged in this period",
      description:
        "Mark scheduled doses as Taken, Missed, or Skipped in Medicine Reminders to track adherence here.",
      tone: "neutral"
    });
  } else {
    insights.push({
      title: "No medicines tracked yet",
      description:
        "Add your medicines in Medicine Reminders to receive schedule reminders and track dose outcomes.",
      tone: "neutral"
    });
  }

  if (reports.total > 0) {
    const recent = reports.recent[0];
    insights.push({
      title: "Medical reports on file",
      description: `${reports.total} medical report(s) are dated within this period. Most recent: ${recent.title} (${REPORT_TYPE_LABELS[recent.reportType] || "Other"}).`,
      tone: "positive"
    });
  } else {
    insights.push({
      title: "No medical reports uploaded in this period",
      description:
        "Upload relevant prescriptions, lab results, or imaging reports to keep your health records together.",
      tone: "neutral"
    });
  }

  if (profile.completion < 75) {
    insights.push({
      title: "Complete your health profile",
      description: `Your health profile is ${profile.completion}% complete. Add blood group, allergies, medical conditions, and emergency contact details for better context.`,
      tone: "warning"
    });
  }

  return insights;
};

const buildRecommendations = ({ prediction, reminders, reports, profile, symptoms }) => {
  const recommendations = [];
  const latest = prediction.latest;

  if (latest && latest.risk !== "Low") {
    recommendations.push(
      "Review your latest health assessment results with a qualified healthcare professional."
    );
  }

  if (latest?.inputs) {
    const inputs = latest.inputs;
    if (lastBmiIsOutsideRange(latest)) {
      recommendations.push(
        "Discuss a healthy weight management plan with a healthcare professional."
      );
    }
    if (Number(inputs.systolic) >= 130 || Number(inputs.diastolic) >= 80) {
      recommendations.push(
        "Recheck your blood pressure and discuss the reading with a healthcare professional."
      );
    }
    if (Number(inputs.glucose) >= 100) {
      recommendations.push(
        "Discuss your glucose reading and whether further testing is appropriate."
      );
    }
    if (Number(inputs.cholesterol) >= 200) {
      recommendations.push(
        "Discuss your cholesterol reading and a suitable heart-healthy lifestyle plan."
      );
    }
    if (inputs.smoking === "yes") {
      recommendations.push("Consider professional support to help you stop smoking.");
    }
    if (inputs.activity === "low") {
      recommendations.push(
        "If medically suitable, gradually increase regular physical activity."
      );
    }
  }

  if (symptoms.severeCount > 0) {
    recommendations.push(
      "Seek medical care promptly for severe or worsening symptoms."
    );
  }

  if (reminders.totalLogged > 0 && reminders.adherenceRate < 80) {
    recommendations.push(
      "Follow your medicine schedule closely and mark each dose so adherence stays accurate."
    );
  }

  if (reports.total > 0) {
    recommendations.push(
      "Keep your uploaded medical reports available for your next consultation."
    );
  } else {
    recommendations.push(
      "Upload relevant prescriptions, lab results, or imaging reports to your medical records."
    );
  }

  if (profile.completion < 85) {
    recommendations.push(
      "Keep your health profile updated with blood group, allergies, conditions, and emergency contact."
    );
  }

  recommendations.push(
    "Continue healthy lifestyle habits and routine preventive health checkups."
  );

  return [...new Set(recommendations)];
};

const lastBmiIsOutsideRange = (latest) => {
  const bmi = Number(latest.bmi);
  return Number.isFinite(bmi) && (bmi < 18.5 || bmi >= 25);
};

const buildAnalysisData = async (patient, range) => {
  const patientId = patient._id;

  const [predictions, symptoms, reminders, reports] = await Promise.all([
    Prediction.find({
      patient: patientId,
      createdAt: { $gte: range.startDate, $lte: range.endDate }
    })
      .sort({ createdAt: 1 })
      .lean(),
    Symptom.find({
      patient: patientId,
      createdAt: { $gte: range.startDate, $lte: range.endDate }
    })
      .sort({ createdAt: 1 })
      .lean(),
    Reminder.find({ patient: patientId }).lean(),
    MedicalReport.find({
      patient: patientId,
      reportDate: { $gte: range.startDate, $lte: range.endDate }
    })
      .sort({ reportDate: 1 })
      .lean()
  ]);

  const riskScore = round1(
    predictions.reduce((sum, item) => sum + Number(item.score || 0), 0) /
      predictions.length
  );
  const averageRiskScore = predictions.length ? riskScore : null;

  const predictionTrendMap = new Map();
  predictions.forEach((item) => {
    const dateKey = toDateKey(item.createdAt);
    if (!dateKey) return;
    const entry = predictionTrendMap.get(dateKey) || {
      date: dateKey,
      scores: [],
      risk: "Low",
      assessmentType: item.assessmentType
    };
    entry.scores.push(Number(item.score || 0));
    entry.risk = item.risk;
    entry.assessmentType = item.assessmentType;
    predictionTrendMap.set(dateKey, entry);
  });
  const predictionTrend = [...predictionTrendMap.values()]
    .map((entry) => ({
      date: entry.date,
      averageScore: round1(
        entry.scores.reduce((sum, score) => sum + score, 0) / entry.scores.length
      ),
      latestScore: entry.scores[entry.scores.length - 1],
      risk: entry.risk,
      assessmentType: entry.assessmentType,
      count: entry.scores.length
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const latestPredictionDoc = predictions[predictions.length - 1] || null;
  const latestPrediction = latestPredictionDoc
    ? {
        _id: latestPredictionDoc._id,
        assessmentType: latestPredictionDoc.assessmentType,
        assessmentName:
          ASSESSMENT_NAMES[latestPredictionDoc.assessmentType] ||
          "Health Assessment",
        score: latestPredictionDoc.score,
        risk: latestPredictionDoc.risk,
        bmi: latestPredictionDoc.bmi,
        bmiCategory: latestPredictionDoc.bmiCategory,
        summary: latestPredictionDoc.summary,
        inputs: latestPredictionDoc.inputs || {},
        readings: latestPredictionDoc.readings || {},
        recommendations: latestPredictionDoc.recommendations || [],
        createdAt: latestPredictionDoc.createdAt
      }
    : null;

  const symptomCounts = {};
  const symptomTrendMap = new Map();
  let severeCount = 0;
  let unresolvedCount = 0;

  symptoms.forEach((item) => {
    (item.symptoms || []).forEach((symptom) => {
      symptomCounts[symptom] = (symptomCounts[symptom] || 0) + 1;
    });
    if (item.severity === "severe") severeCount += 1;
    if (!item.isResolved) unresolvedCount += 1;

    const dateKey = toDateKey(item.createdAt);
    if (!dateKey) return;
    const entry = symptomTrendMap.get(dateKey) || {
      date: dateKey,
      count: 0,
      severe: 0
    };
    entry.count += 1;
    if (item.severity === "severe") entry.severe += 1;
    symptomTrendMap.set(dateKey, entry);
  });

  const commonSymptoms = Object.entries(symptomCounts)
    .map(([symptom, count]) => ({ symptom, count }))
    .sort((a, b) => b.count - a.count || a.symptom.localeCompare(b.symptom))
    .slice(0, 5);

  const latestSymptomDoc = symptoms[symptoms.length - 1] || null;
  const latestSymptom = latestSymptomDoc
    ? {
        _id: latestSymptomDoc._id,
        symptoms: latestSymptomDoc.symptoms || [],
        severity: latestSymptomDoc.severity,
        duration: latestSymptomDoc.duration,
        description: latestSymptomDoc.description || "",
        analysis: latestSymptomDoc.aiPrediction || "",
        recommendedActions: latestSymptomDoc.recommendedActions || [],
        createdAt: latestSymptomDoc.createdAt
      }
    : null;

  const symptomTrend = [...symptomTrendMap.values()].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const doses = { taken: 0, missed: 0, skipped: 0 };
  const doseTrendMap = new Map();
  let activeMedicines = 0;

  reminders.forEach((medicine) => {
    if (medicine.startDate <= range.to && medicine.endDate >= range.from) {
      activeMedicines += 1;
    }
    (medicine.doseLogs || []).forEach((log) => {
      if (log.date < range.from || log.date > range.to) return;
      const statusKey =
        typeof log.status === "string" ? log.status.toLowerCase() : "";
      if (!Object.prototype.hasOwnProperty.call(doses, statusKey)) return;
      doses[statusKey] += 1;

      const entry = doseTrendMap.get(log.date) || {
        date: log.date,
        taken: 0,
        missed: 0,
        skipped: 0
      };
      entry[statusKey] += 1;
      doseTrendMap.set(log.date, entry);
    });
  });

  const totalLogged = doses.taken + doses.missed + doses.skipped;
  const adherenceRate = totalLogged
    ? round1((doses.taken / totalLogged) * 100)
    : null;

  const doseTrend = [...doseTrendMap.values()]
    .map((entry) => {
      const logged = entry.taken + entry.missed + entry.skipped;
      return {
        ...entry,
        total: logged,
        adherenceRate: logged ? round1((entry.taken / logged) * 100) : null
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  const reportTypeCounts = {};
  reports.forEach((report) => {
    reportTypeCounts[report.reportType] =
      (reportTypeCounts[report.reportType] || 0) + 1;
  });

  const recentReports = [...reports]
    .sort((a, b) => new Date(b.reportDate) - new Date(a.reportDate))
    .slice(0, 3)
    .map((report) => ({
      _id: report._id,
      title: report.title,
      reportType: report.reportType,
      reportTypeLabel: REPORT_TYPE_LABELS[report.reportType] || "Other",
      reportDate: report.reportDate,
      fileName: report.fileName || ""
    }));

  const derivedAge =
    patient.dateOfBirth && isValidDateString(patient.dateOfBirth)
      ? computeAge(patient.dateOfBirth)
      : null;
  const profileAge =
    derivedAge !== null
      ? derivedAge
      : patient.age !== null && patient.age !== undefined
        ? patient.age
        : null;

  const profileFields = [
    patient.name,
    patient.email,
    patient.phone,
    profileAge,
    patient.gender,
    patient.address,
    patient.bloodGroup,
    patient.allergies,
    patient.medicalConditions,
    patient.currentMedications,
    patient.previousMedicalHistory,
    patient.emergencyContact
  ];
  const filledFields = profileFields.filter(
    (value) => value !== null && value !== undefined && String(value).trim() !== ""
  ).length;
  const profileCompletion = Math.round((filledFields / profileFields.length) * 100);

  const profile = {
    name: patient.name || "",
    email: patient.email || "",
    phone: patient.phone || "",
    age: profileAge,
    dateOfBirth: patient.dateOfBirth || "",
    gender: patient.gender || "",
    bloodGroup: patient.bloodGroup || "",
    allergies: patient.allergies || "",
    medicalConditions: patient.medicalConditions || "",
    currentMedications: patient.currentMedications || "",
    previousMedicalHistory: patient.previousMedicalHistory || "",
    emergencyContact: patient.emergencyContact || "",
    profileCompletion
  };

  const prediction = {
    total: predictions.length,
    averageRiskScore,
    latest: latestPrediction,
    trend: predictionTrend
  };

  const symptomSummary = {
    total: symptoms.length,
    severeCount,
    unresolvedCount,
    resolvedCount: symptoms.length - unresolvedCount,
    commonSymptoms,
    trend: symptomTrend,
    latest: latestSymptom
  };

  const reminderSummary = {
    totalMedicines: reminders.length,
    activeMedicines,
    doses,
    totalLogged,
    adherenceRate,
    trend: doseTrend
  };

  const reportSummary = {
    total: reports.length,
    byType: reportTypeCounts,
    recent: recentReports
  };

  const metrics = {
    latestRiskScore: latestPrediction ? latestPrediction.score : null,
    latestRiskLevel: latestPrediction ? latestPrediction.risk : null,
    averageRiskScore,
    predictionCount: predictions.length,
    symptomCount: symptoms.length,
    unresolvedSymptomCount: unresolvedCount,
    severeSymptomCount: severeCount,
    reportCount: reports.length,
    totalMedicines: reminders.length,
    activeMedicines,
    dosesTaken: doses.taken,
    dosesMissed: doses.missed,
    dosesSkipped: doses.skipped,
    dosesLogged: totalLogged,
    adherenceRate,
    profileCompletion
  };

  const summary = {
    period: { from: range.from, to: range.to },
    profile,
    prediction,
    symptoms: symptomSummary,
    reminders: reminderSummary,
    reports: reportSummary,
    metrics
  };

  const insights = buildInsights({
    profile: { completion: profileCompletion },
    prediction,
    symptoms: symptomSummary,
    reminders: reminderSummary,
    reports: reportSummary
  });

  const recommendations = buildRecommendations({
    prediction,
    reminders: reminderSummary,
    reports: reportSummary,
    profile: { completion: profileCompletion },
    symptoms: symptomSummary
  });

  return { summary, insights, recommendations };
};

const getPatient = async (userId) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) return null;
  return User.findById(userId).select("-password").lean();
};

export const getHealthAnalysisSummary = async (req, res) => {
  try {
    const range = resolveRange(req.query);
    if (range.error) {
      return res.status(400).json({ success: false, message: range.error });
    }

    const patient = await getPatient(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found."
      });
    }

    const { summary, insights, recommendations } = await buildAnalysisData(
      patient,
      range
    );

    return res.status(200).json({
      success: true,
      summary: { ...summary, insights, recommendations }
    });
  } catch (error) {
    console.error("Get health analysis summary error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load health analysis. Please try again."
    });
  }
};

export const generateHealthAnalysis = async (req, res) => {
  try {
    const range = resolveRange(req.body);
    if (range.error) {
      return res.status(400).json({ success: false, message: range.error });
    }

    const patient = await getPatient(req.user.id);
    if (!patient) {
      return res.status(404).json({
        success: false,
        message: "Patient profile not found."
      });
    }

    const { summary, insights, recommendations } = await buildAnalysisData(
      patient,
      range
    );

    const analysis = await HealthAnalysis.create({
      patient: req.user.id,
      periodStart: range.from,
      periodEnd: range.to,
      generatedAt: new Date(),
      metrics: summary.metrics,
      summary,
      insights,
      recommendations
    });

    return res.status(201).json({
      success: true,
      message: "Health analysis saved successfully.",
      analysis: serializeAnalysis(analysis)
    });
  } catch (error) {
    console.error("Generate health analysis error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to save health analysis. Please try again."
    });
  }
};

export const getHealthAnalysisHistory = async (req, res) => {
  try {
    const { from, to } = req.query;
    const filter = { patient: req.user.id };

    if (from !== undefined && from !== "") {
      if (!isValidDateString(String(from).trim())) {
        return res.status(400).json({
          success: false,
          message: "Invalid start date filter. Use YYYY-MM-DD format."
        });
      }
      filter.periodEnd = { $gte: String(from).trim() };
    }

    if (to !== undefined && to !== "") {
      if (!isValidDateString(String(to).trim())) {
        return res.status(400).json({
          success: false,
          message: "Invalid end date filter. Use YYYY-MM-DD format."
        });
      }
      filter.periodStart = { $lte: String(to).trim() };
    }

    if (filter.periodEnd && filter.periodStart) {
      const start = String(to).trim();
      // periodEnd >= from and periodStart <= to is invalid when range is inverted.
      const fromValue = filter.periodEnd.$gte;
      if (fromValue > start) {
        return res.status(400).json({
          success: false,
          message: "Start date must be on or before end date."
        });
      }
    }

    const history = await HealthAnalysis.find(filter)
      .sort({ generatedAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({
      success: true,
      count: history.length,
      history: history.map(serializeAnalysis)
    });
  } catch (error) {
    console.error("Get health analysis history error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load analysis history. Please try again."
    });
  }
};

export const deleteHealthAnalysis = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid analysis ID."
      });
    }

    const deleted = await HealthAnalysis.findOneAndDelete({
      _id: req.params.id,
      patient: req.user.id
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Health analysis not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Health analysis deleted successfully."
    });
  } catch (error) {
    console.error("Delete health analysis error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete health analysis. Please try again."
    });
  }
};
