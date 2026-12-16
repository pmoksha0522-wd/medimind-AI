import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import {
  Activity,
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Eye,
  HeartPulse,
  Info,
  Loader2,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
  Trash2,
  TrendingUp,
  User
} from "lucide-react";
import "../styles/patientPages.css";
import "./Prediction.css";

const API_URL = "http://localhost:5000/api/predictions";
const PROFILE_URL = "http://localhost:5000/api/profile/patient";

const EMPTY_FORM = {
  name: "",
  age: "",
  gender: "",
  height: "",
  weight: "",
  systolic: "",
  diastolic: "",
  glucose: "",
  cholesterol: "",
  heartRate: "",
  smoking: "no",
  activity: "moderate",
  sleep: "7",
  water: "2",
  familyDiabetes: "no",
  familyHeartDisease: "no"
};

const ASSESSMENT_OPTIONS = [
  {
    value: "general",
    label: "General Health",
    description: "Overall screening",
    icon: Activity
  },
  {
    value: "diabetes",
    label: "Diabetes Risk",
    description: "Glucose & family history",
    icon: TrendingUp
  },
  {
    value: "heart",
    label: "Heart Disease",
    description: "Heart-health indicators",
    icon: HeartPulse
  },
  {
    value: "bmi",
    label: "BMI & Weight",
    description: "Height and weight focus",
    icon: Scale
  }
];

const ASSESSMENT_NAMES = {
  general: "General Health Assessment",
  diabetes: "Diabetes Risk Assessment",
  heart: "Heart Disease Risk Assessment",
  bmi: "BMI & Weight Analysis"
};

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`
});

const mapProfileGender = (value) => {
  const key = String(value || "").trim().toLowerCase();
  if (key === "male") return "male";
  if (key === "female") return "female";
  if (key === "other") return "other";
  if (key === "prefer not to say" || key === "prefer-not-to-say") {
    return "prefer-not-to-say";
  }
  return "";
};

const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  });
};

const riskClass = (risk) => {
  if (risk === "Low") return "risk-low";
  if (risk === "Moderate") return "risk-moderate";
  return "risk-high";
};

const riskColor = (risk) => {
  if (risk === "Low") return "#12724f";
  if (risk === "Moderate") return "#b54708";
  return "#b42318";
};

function Prediction() {
  const { user } = useAuth();
  const [assessmentType, setAssessmentType] = useState("general");
  const [patientDefaults, setPatientDefaults] = useState({
    name: user?.name || "",
    age: "",
    gender: ""
  });
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    name: user?.name || ""
  });
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    loadHistory();
    loadPatientDefaults();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPatientDefaults = async () => {
    try {
      const response = await axios.get(PROFILE_URL, {
        headers: authHeaders()
      });
      if (!response.data?.success || !response.data.patient) return;
      const patient = response.data.patient;
      const defaults = {
        name: patient.name || user?.name || "",
        age:
          patient.age !== null && patient.age !== undefined
            ? String(patient.age)
            : "",
        gender: mapProfileGender(patient.gender)
      };
      setPatientDefaults(defaults);
      setForm((previous) => ({
        ...previous,
        name: previous.name || defaults.name,
        age: previous.age || defaults.age,
        gender: previous.gender || defaults.gender
      }));
    } catch {
      // Prefill is optional; the patient can still enter values manually.
    }
  };

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      setHistoryError("");
      const response = await axios.get(API_URL, {
        headers: authHeaders()
      });
      if (response.data?.success) {
        setHistory(response.data.predictions || []);
      }
    } catch (err) {
      setHistoryError(
        err.response?.data?.message ||
          "Failed to load your assessment history. Please try again."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const bmi = useMemo(() => {
    const height = Number(form.height) / 100;
    const weight = Number(form.weight);
    if (!height || !weight) return null;
    return Number((weight / (height * height)).toFixed(1));
  }, [form.height, form.weight]);

  const bmiCategory = useMemo(() => {
    if (!bmi) return "Not calculated";
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Normal weight";
    if (bmi < 30) return "Overweight";
    return "Obesity range";
  }, [bmi]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  };

  const validateForm = () => {
    const requiredNumbers = [
      ["age", "Age", 1, 120],
      ["systolic", "Systolic blood pressure", 50, 300],
      ["diastolic", "Diastolic blood pressure", 30, 200],
      ["glucose", "Blood glucose", 20, 1000],
      ["cholesterol", "Cholesterol", 50, 1000],
      ["heartRate", "Heart rate", 20, 250]
    ];

    for (const [key, label, min, max] of requiredNumbers) {
      const value = Number(form[key]);
      if (
        form[key] === "" ||
        !Number.isFinite(value) ||
        value < min ||
        value > max
      ) {
        return `${label} must be between ${min} and ${max}.`;
      }
    }

    if (form.height !== "") {
      const heightVal = Number(form.height);
      if (!Number.isFinite(heightVal) || heightVal < 50 || heightVal > 250) {
        return "Height must be between 50 and 250 cm (optional field).";
      }
    }

    if (form.weight !== "") {
      const weightVal = Number(form.weight);
      if (!Number.isFinite(weightVal) || weightVal < 2 || weightVal > 400) {
        return "Weight must be between 2 and 400 kg (optional field).";
      }
    }

    if (!form.name.trim() || !form.gender) {
      return "Please enter your name and select your gender.";
    }

    if (Number(form.systolic) <= Number(form.diastolic)) {
      return "Systolic pressure must be higher than diastolic pressure.";
    }

    if (
      form.sleep !== "" &&
      (Number.isNaN(Number(form.sleep)) ||
        Number(form.sleep) < 0 ||
        Number(form.sleep) > 24)
    ) {
      return "Enter a valid sleep duration between 0 and 24 hours.";
    }

    if (
      form.water !== "" &&
      (Number.isNaN(Number(form.water)) ||
        Number(form.water) < 0 ||
        Number(form.water) > 20)
    ) {
      return "Enter a valid daily water intake between 0 and 20 litres.";
    }

    return "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting) return;

    setError("");
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(
        API_URL,
        {
          assessmentType,
          ...form
        },
        { headers: authHeaders() }
      );

      if (!response.data?.success || !response.data.prediction) {
        throw new Error(
          response.data?.message || "Unable to generate health assessment."
        );
      }

      const savedPrediction = response.data.prediction;
      setResult(savedPrediction);
      setHistory((previous) => [
        savedPrediction,
        ...previous.filter((item) => item._id !== savedPrediction._id)
      ]);

      setTimeout(() => {
        document
          .getElementById("prediction-report")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to generate health assessment. Please check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setForm({
      ...EMPTY_FORM,
      ...patientDefaults
    });
    setResult(null);
    setError("");
  };

  const deleteHistory = async (id) => {
    if (deletingId) return;
    setDeletingId(id);
    setError("");
    try {
      await axios.delete(`${API_URL}/${id}`, { headers: authHeaders() });
      setHistory((previous) => previous.filter((item) => item._id !== id));
      if (result?._id === id || result?.id === id) setResult(null);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to delete assessment. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const viewHistoryItem = (item) => {
    setResult(item);
    setError("");
    setTimeout(() => {
      document
        .getElementById("prediction-report")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  };

  return (
    <div className="mm-patient-page prediction-page">
      <header className="mm-page-header">
        <div className="mm-page-header-copy">
          <p className="mm-eyebrow">HEALTH INTELLIGENCE</p>
          <h1 className="mm-page-title">AI Health Prediction</h1>
          <p className="mm-page-subtitle">
            Assess your health indicators and explore your personalized screening
            results. Your assessment history is saved securely to your account.
          </p>
        </div>
        <span className="mm-page-badge">
          <ShieldCheck size={16} />
          Educational screening
        </span>
      </header>

      <div className="pred-info-grid">
        <div className="mm-card pred-info-card">
          <span className="mm-stat-icon">
            <ClipboardList size={19} />
          </span>
          <div>
            <h3>Health Assessment</h3>
            <p>Review your key health indicators in one guided form.</p>
          </div>
        </div>
        <div className="mm-card pred-info-card">
          <span className="mm-stat-icon">
            <Scale size={19} />
          </span>
          <div>
            <h3>BMI Calculator</h3>
            <p>Automatic BMI preview when height and weight are provided.</p>
          </div>
        </div>
        <div className="mm-card pred-info-card">
          <span className="mm-stat-icon">
            <TrendingUp size={19} />
          </span>
          <div>
            <h3>Risk Analysis</h3>
            <p>Transparent screening estimates with saved history.</p>
          </div>
        </div>
      </div>

      <form className="mm-card pred-form" onSubmit={handleSubmit} noValidate>
        <fieldset className="pred-fieldset" disabled={submitting}>
          <div className="pred-form-section">
            <div className="pred-section-heading">
              <span className="pred-step">01</span>
              <div>
                <h2>Assessment Type</h2>
                <p>Choose the screening focus that best matches your concern.</p>
              </div>
            </div>

            <div className="pred-type-grid" role="group" aria-label="Assessment type">
              {ASSESSMENT_OPTIONS.map((option) => {
                const Icon = option.icon;
                const active = assessmentType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    className={`pred-type-option ${active ? "active" : ""}`}
                    aria-pressed={active}
                    onClick={() => {
                      setAssessmentType(option.value);
                      setResult(null);
                      setError("");
                    }}
                  >
                    <span className="pred-type-icon">
                      <Icon size={18} />
                    </span>
                    <span>
                      <strong>{option.label}</strong>
                      <small>{option.description}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pred-form-section">
            <div className="pred-section-heading">
              <span className="pred-step">02</span>
              <div>
                <h2>Personal Information</h2>
                <p>Your basic details help contextualize the screening estimate.</p>
              </div>
            </div>

            <div className="pred-grid pred-grid-3">
              <div className="pred-field pred-span-2">
                <label className="mm-label" htmlFor="pred-name">
                  Full Name *
                </label>
                <input
                  id="pred-name"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your name"
                  maxLength={120}
                  required
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-age">
                  Age *
                </label>
                <input
                  id="pred-age"
                  type="number"
                  name="age"
                  value={form.age}
                  onChange={handleChange}
                  placeholder="Age in years"
                  min="1"
                  max="120"
                  required
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-gender">
                  Gender *
                </label>
                <select
                  id="pred-gender"
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                  <option value="prefer-not-to-say">Prefer not to say</option>
                </select>
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-height">
                  Height (cm) <span className="pred-optional">Optional</span>
                </label>
                <input
                  id="pred-height"
                  type="number"
                  name="height"
                  value={form.height}
                  onChange={handleChange}
                  placeholder="e.g. 170"
                  min="50"
                  max="250"
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-weight">
                  Weight (kg) <span className="pred-optional">Optional</span>
                </label>
                <input
                  id="pred-weight"
                  type="number"
                  name="weight"
                  value={form.weight}
                  onChange={handleChange}
                  placeholder="e.g. 65"
                  min="2"
                  max="400"
                  step="0.1"
                />
              </div>
            </div>

            <div className="pred-bmi-preview">
              <div className="pred-bmi-copy">
                <span>Your calculated BMI</span>
                <strong>{bmi ?? "--"}</strong>
                <small>{bmiCategory}</small>
              </div>
              <span className="pred-bmi-note">
                Automatically calculated when height and weight are entered
              </span>
            </div>
          </div>

          <div className="pred-form-section">
            <div className="pred-section-heading">
              <span className="pred-step">03</span>
              <div>
                <h2>Medical Information</h2>
                <p>Enter your latest available readings.</p>
              </div>
            </div>

            <div className="pred-grid pred-grid-3">
              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-systolic">
                  Systolic Blood Pressure (mmHg) *
                </label>
                <input
                  id="pred-systolic"
                  type="number"
                  name="systolic"
                  value={form.systolic}
                  onChange={handleChange}
                  placeholder="e.g. 120"
                  min="50"
                  max="300"
                  required
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-diastolic">
                  Diastolic Blood Pressure (mmHg) *
                </label>
                <input
                  id="pred-diastolic"
                  type="number"
                  name="diastolic"
                  value={form.diastolic}
                  onChange={handleChange}
                  placeholder="e.g. 80"
                  min="30"
                  max="200"
                  required
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-glucose">
                  Blood Glucose (mg/dL) *
                </label>
                <input
                  id="pred-glucose"
                  type="number"
                  name="glucose"
                  value={form.glucose}
                  onChange={handleChange}
                  placeholder="Fasting reading"
                  min="20"
                  max="1000"
                  required
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-cholesterol">
                  Total Cholesterol (mg/dL) *
                </label>
                <input
                  id="pred-cholesterol"
                  type="number"
                  name="cholesterol"
                  value={form.cholesterol}
                  onChange={handleChange}
                  placeholder="e.g. 180"
                  min="50"
                  max="1000"
                  required
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-heart-rate">
                  Heart Rate (BPM) *
                </label>
                <input
                  id="pred-heart-rate"
                  type="number"
                  name="heartRate"
                  value={form.heartRate}
                  onChange={handleChange}
                  placeholder="e.g. 72"
                  min="20"
                  max="250"
                  required
                />
              </div>
            </div>
          </div>

          <div className="pred-form-section">
            <div className="pred-section-heading">
              <span className="pred-step">04</span>
              <div>
                <h2>Lifestyle Information</h2>
                <p>These habits add useful context to your screening result.</p>
              </div>
            </div>

            <div className="pred-grid pred-grid-3">
              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-smoking">
                  Smoking Habits
                </label>
                <select
                  id="pred-smoking"
                  name="smoking"
                  value={form.smoking}
                  onChange={handleChange}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-activity">
                  Physical Activity
                </label>
                <select
                  id="pred-activity"
                  name="activity"
                  value={form.activity}
                  onChange={handleChange}
                >
                  <option value="low">Low</option>
                  <option value="moderate">Moderate</option>
                  <option value="high">High</option>
                </select>
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-sleep">
                  Sleep Duration (hours)
                </label>
                <input
                  id="pred-sleep"
                  type="number"
                  name="sleep"
                  value={form.sleep}
                  onChange={handleChange}
                  min="0"
                  max="24"
                  step="0.5"
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-water">
                  Daily Water Intake (litres)
                </label>
                <input
                  id="pred-water"
                  type="number"
                  name="water"
                  value={form.water}
                  onChange={handleChange}
                  min="0"
                  max="20"
                  step="0.5"
                />
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-family-diabetes">
                  Family History of Diabetes
                </label>
                <select
                  id="pred-family-diabetes"
                  name="familyDiabetes"
                  value={form.familyDiabetes}
                  onChange={handleChange}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </div>

              <div className="pred-field">
                <label className="mm-label" htmlFor="pred-family-heart">
                  Family History of Heart Disease
                </label>
                <select
                  id="pred-family-heart"
                  name="familyHeartDisease"
                  value={form.familyHeartDisease}
                  onChange={handleChange}
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                </select>
              </div>
            </div>

            {error && (
              <div className="mm-alert mm-alert-error pred-error" role="alert">
                <AlertCircle size={18} />
                <p>{error}</p>
              </div>
            )}

            <div className="pred-actions">
              <button
                type="button"
                className="mm-btn mm-btn-secondary"
                onClick={resetForm}
              >
                <RotateCcw size={16} />
                Reset Form
              </button>
              <button
                type="submit"
                className="mm-btn mm-btn-primary"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 size={17} className="mm-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Activity size={17} />
                    Generate Health Assessment
                  </>
                )}
              </button>
            </div>
          </div>
        </fieldset>
      </form>

      {result && (
        <section
          className="mm-card pred-result-card"
          id="prediction-report"
          aria-live="polite"
        >
          <div className="pred-result-header">
            <div>
              <span className="pred-result-tag">ASSESSMENT RESULT</span>
              <h2>Your Assessment Results</h2>
            </div>
            <button
              className="mm-btn mm-btn-secondary mm-btn-sm pred-no-print"
              type="button"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              Print Report
            </button>
          </div>

          <div className="pred-result-main">
            <div className={`pred-score-ring ${riskClass(result.risk)}`}>
              <div
                className="pred-score-circle"
                style={{
                  background: `conic-gradient(${riskColor(
                    result.risk
                  )} ${Number(result.score) * 3.6}deg, #e7eff7 0deg)`
                }}
              >
                <div className="pred-score-inner">
                  <strong>{result.score}</strong>
                  <span>out of 100</span>
                </div>
              </div>
            </div>

            <div className="pred-result-copy">
              <span className={`risk-badge ${riskClass(result.risk)}`}>
                {result.risk} Risk
              </span>
              <h3>
                {ASSESSMENT_NAMES[result.type] ||
                  result.assessmentName ||
                  "Health Assessment"}
              </h3>
              <p>
                {result.summary ||
                  `Your educational screening estimate is ${String(
                    result.risk || ""
                  ).toLowerCase()}. This score is based on the indicators you entered.`}
              </p>
              <div className="pred-result-meta">
                <span>
                  <Calendar size={14} />
                  {formatDateTime(result.date || result.createdAt)}
                </span>
                {result.name && (
                  <span>
                    <User size={14} />
                    {result.name}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="pred-indicators">
            <div className="pred-indicator">
              <span>BMI</span>
              <strong>{result.bmi ?? "N/A"}</strong>
              <small>{result.bmiCategory || "Not calculated"}</small>
            </div>
            <div className="pred-indicator">
              <span>Blood Pressure</span>
              <strong>{result.readings?.bloodPressure || "—"}</strong>
              <small>mmHg</small>
            </div>
            <div className="pred-indicator">
              <span>Glucose</span>
              <strong>{result.readings?.glucose ?? "—"}</strong>
              <small>mg/dL</small>
            </div>
            <div className="pred-indicator">
              <span>Cholesterol</span>
              <strong>{result.readings?.cholesterol ?? "—"}</strong>
              <small>mg/dL</small>
            </div>
            <div className="pred-indicator">
              <span>Heart Rate</span>
              <strong>{result.readings?.heartRate ?? "—"}</strong>
              <small>BPM</small>
            </div>
          </div>

          <div className="pred-recommendations">
            <div className="pred-subheading">
              <CheckCircle2 size={19} />
              <h3>Personalized Health Recommendations</h3>
            </div>
            <ul className="pred-rec-list">
              {(result.recommendations || []).map((recommendation, index) => (
                <li key={index}>
                  <CheckCircle2 size={16} />
                  <span>{recommendation}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="pred-disclaimer">
            <Info size={17} />
            <span>
              Important: This is an educational, rule-based screening tool, not
              a clinically validated risk calculator, AI diagnosis, or substitute
              for medical advice. Results may not reflect your actual health
              risk. Consult a qualified healthcare professional for interpretation
              and diagnosis. If you have severe symptoms or an emergency, seek
              urgent medical care.
            </span>
          </p>
        </section>
      )}

      <section className="mm-card pred-history">
        <div className="pred-history-header">
          <div>
            <h2>Recent Assessment History</h2>
            <p>Saved assessments are stored permanently in your account.</p>
          </div>
          <div className="pred-history-actions">
            <span className="mm-badge mm-badge-blue">
              {history.length} assessment{history.length !== 1 ? "s" : ""}
            </span>
            <button
              type="button"
              className="mm-btn mm-btn-secondary mm-btn-sm"
              onClick={loadHistory}
              disabled={historyLoading}
            >
              <RotateCcw
                size={14}
                className={historyLoading ? "mm-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {historyError && (
          <div className="mm-alert mm-alert-error pred-history-error">
            <AlertCircle size={18} />
            <p>{historyError}</p>
          </div>
        )}

        {historyLoading ? (
          <div className="mm-loading-state">
            <Loader2 size={28} className="mm-spin" />
            <p>Loading your assessment history...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="mm-empty">
            <span className="mm-empty-icon">
              <ClipboardList size={26} />
            </span>
            <h3>No assessments yet</h3>
            <p>
              Complete your first health assessment above to see results and
              saved history here.
            </p>
          </div>
        ) : (
          <div className="pred-table-wrap">
            <table className="pred-history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Assessment</th>
                  <th>Score</th>
                  <th>Risk Level</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item._id || item.id}>
                    <td data-label="Date">
                      {formatDateTime(item.date || item.createdAt)}
                    </td>
                    <td data-label="Assessment">
                      {ASSESSMENT_NAMES[item.type] ||
                        item.assessmentName ||
                        "Health Assessment"}
                    </td>
                    <td data-label="Score">
                      <strong>{item.score}</strong>
                      <span className="pred-score-denom"> / 100</span>
                    </td>
                    <td data-label="Risk Level">
                      <span className={`risk-badge ${riskClass(item.risk)}`}>
                        {item.risk}
                      </span>
                    </td>
                    <td data-label="Actions">
                      <div className="pred-row-actions">
                        <button
                          type="button"
                          className="mm-btn mm-btn-ghost mm-btn-sm"
                          onClick={() => viewHistoryItem(item)}
                        >
                          <Eye size={14} />
                          View
                        </button>
                        <button
                          type="button"
                          className="mm-btn mm-btn-danger mm-btn-sm"
                          onClick={() => deleteHistory(item._id || item.id)}
                          disabled={deletingId === (item._id || item.id)}
                        >
                          {deletingId === (item._id || item.id) ? (
                            <Loader2 size={14} className="mm-spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Prediction;
