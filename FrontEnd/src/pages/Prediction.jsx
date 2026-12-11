
// import React from "react";

// function Prediction() {
//   return (
//     <div className="page">
//       <h1>AI Health Prediction</h1>
//       <p>Check your health risk assessment here.</p>
//     </div>
//   );
// }

// export default Prediction;



import React, { useMemo, useState } from "react";
import "./Prediction.css";

function Prediction() {
  const [assessmentType, setAssessmentType] = useState("general");
  const [form, setForm] = useState({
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
    familyHeartDisease: "no",
  });

  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState("");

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

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const calculateRisk = () => {
    let score = 0;
    const age = Number(form.age);
    const systolic = Number(form.systolic);
    const diastolic = Number(form.diastolic);
    const glucose = Number(form.glucose);
    const cholesterol = Number(form.cholesterol);

    // General screening indicators
    if (age >= 60) score += 15;
    else if (age >= 45) score += 10;
    else if (age >= 35) score += 5;

    if (bmi >= 30) score += 15;
    else if (bmi >= 25) score += 8;
    else if (bmi < 18.5) score += 5;

    if (systolic >= 180 || diastolic >= 120) score += 25;
    else if (systolic >= 140 || diastolic >= 90) score += 15;
    else if (systolic >= 130 || diastolic >= 80) score += 8;

    if (glucose >= 200) score += 20;
    else if (glucose >= 126) score += 15;
    else if (glucose >= 100) score += 7;

    if (cholesterol >= 240) score += 15;
    else if (cholesterol >= 200) score += 8;

    if (form.smoking === "yes") score += 12;
    if (form.activity === "low") score += 8;
    if (Number(form.sleep) < 6) score += 5;
    if (form.familyDiabetes === "yes") score += 5;
    if (form.familyHeartDisease === "yes") score += 5;

    // Category-specific emphasis
    if (assessmentType === "diabetes") {
      score = Math.min(
        100,
        score +
          (glucose >= 126 ? 10 : 0) +
          (form.familyDiabetes === "yes" ? 5 : 0)
      );
    }

    if (assessmentType === "heart") {
      score = Math.min(
        100,
        score +
          (cholesterol >= 200 ? 8 : 0) +
          (form.smoking === "yes" ? 5 : 0)
      );
    }

    return Math.min(100, score);
  };

  const getRiskLevel = (score) => {
    if (score < 30) return "Low";
    if (score < 60) return "Moderate";
    return "High";
  };

  const getRecommendations = (score) => {
    const recommendations = [];

    if (bmi >= 25) {
      recommendations.push(
        "Discuss a healthy weight management plan with a healthcare professional."
      );
    }

    if (Number(form.systolic) >= 130 || Number(form.diastolic) >= 80) {
      recommendations.push(
        "Your blood pressure reading deserves attention. Recheck it and discuss it with a healthcare professional."
      );
    }

    if (Number(form.glucose) >= 100) {
      recommendations.push(
        "Consider discussing your glucose result and whether further testing is appropriate."
      );
    }

    if (Number(form.cholesterol) >= 200) {
      recommendations.push(
        "Discuss your cholesterol result and a suitable heart-healthy lifestyle plan with your doctor."
      );
    }

    if (form.smoking === "yes") {
      recommendations.push(
        "Consider professional support to help you stop smoking."
      );
    }

    if (form.activity === "low") {
      recommendations.push(
        "If medically suitable, gradually increase regular physical activity."
      );
    }

    if (Number(form.sleep) < 7) {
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

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    const requiredNumbers = [
      ["age", "Age", 1, 120],
      ["height", "Height", 50, 250],
      ["weight", "Weight", 2, 400],
      ["systolic", "Systolic blood pressure", 50, 300],
      ["diastolic", "Diastolic blood pressure", 30, 200],
      ["glucose", "Blood glucose", 20, 1000],
      ["cholesterol", "Cholesterol", 50, 1000],
      ["heartRate", "Heart rate", 20, 250],
    ];

    for (const [key, label, min, max] of requiredNumbers) {
      const value = Number(form[key]);

      if (
        form[key] === "" ||
        !Number.isFinite(value) ||
        value < min ||
        value > max
      ) {
        setError(`${label} must be between ${min} and ${max}.`);
        return;
      }
    }

    if (!form.name.trim() || !form.gender) {
      setError("Please enter your name and select your gender.");
      return;
    }

    if (Number(form.systolic) <= Number(form.diastolic)) {
      setError("Systolic pressure must be higher than diastolic pressure.");
      return;
    }

    if (Number(form.sleep) < 0 || Number(form.sleep) > 24) {
      setError("Enter a valid sleep duration.");
      return;
    }

    const score = calculateRisk();
    const risk = getRiskLevel(score);

    const newResult = {
      id: Date.now(),
      name: form.name,
      date: new Date().toLocaleString(),
      type: assessmentType,
      score,
      risk,
      bmi,
      bmiCategory,
      recommendations: getRecommendations(score),
      readings: {
        bloodPressure: `${form.systolic}/${form.diastolic}`,
        glucose: form.glucose,
        cholesterol: form.cholesterol,
        heartRate: form.heartRate,
      },
    };

    setResult(newResult);
    setHistory((previous) => [newResult, ...previous]);
  };

  const resetForm = () => {
    setForm({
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
      familyHeartDisease: "no",
    });
    setResult(null);
    setError("");
  };

  const deleteHistory = (id) => {
    setHistory((previous) =>
      previous.filter((item) => item.id !== id)
    );

    if (result?.id === id) setResult(null);
  };

  const riskClass = (risk) =>
    risk === "Low"
      ? "risk-low"
      : risk === "Moderate"
        ? "risk-moderate"
        : "risk-high";

  const assessmentNames = {
    general: "General Health Assessment",
    diabetes: "Diabetes Risk Assessment",
    heart: "Heart Disease Risk Assessment",
    bmi: "BMI & Weight Analysis",
  };

  return (
    <div className="prediction-page">
      <div className="prediction-header">
        <div>
          <span className="prediction-tag">HEALTH INTELLIGENCE</span>
          <h1>AI Health Prediction</h1>
          <p>
            Assess your health indicators and explore your
            personalized screening results.
          </p>
        </div>

        <div className="prediction-header-icon">♥</div>
      </div>

      <div className="prediction-info-grid">
        <div className="prediction-info-card">
          <span>📊</span>
          <div>
            <h3>Health Assessment</h3>
            <p>Review your health indicators.</p>
          </div>
        </div>

        <div className="prediction-info-card">
          <span>⚖️</span>
          <div>
            <h3>BMI Calculator</h3>
            <p>Automatic BMI calculation.</p>
          </div>
        </div>

        <div className="prediction-info-card">
          <span>📈</span>
          <div>
            <h3>Risk Analysis</h3>
            <p>Transparent screening estimates.</p>
          </div>
        </div>
      </div>

      <form className="prediction-form" onSubmit={handleSubmit}>
        <div className="prediction-section-heading">
          <div>
            <span className="section-number">01</span>
            <h2>Assessment Information</h2>
          </div>
          <p>Enter your current health information.</p>
        </div>

        <div className="prediction-field">
          <label>Assessment Type</label>
          <select
            value={assessmentType}
            onChange={(e) => {
              setAssessmentType(e.target.value);
              setResult(null);
            }}
          >
            <option value="general">General Health Assessment</option>
            <option value="diabetes">Diabetes Risk Assessment</option>
            <option value="heart">Heart Disease Risk Assessment</option>
            <option value="bmi">BMI & Weight Analysis</option>
          </select>
        </div>

        <div className="prediction-section-heading">
          <div>
            <span className="section-number">02</span>
            <h2>Personal Information</h2>
          </div>
        </div>

        <div className="prediction-fields-grid">
          <div className="prediction-field">
            <label>Full Name *</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="Enter your name"
              required
            />
          </div>

          <div className="prediction-field">
            <label>Age *</label>
            <input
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

          <div className="prediction-field">
            <label>Gender *</label>
            <select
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

          <div className="prediction-field">
            <label>Height (cm) *</label>
            <input
              type="number"
              name="height"
              value={form.height}
              onChange={handleChange}
              placeholder="e.g. 170"
              min="50"
              max="250"
              required
            />
          </div>

          <div className="prediction-field">
            <label>Weight (kg) *</label>
            <input
              type="number"
              name="weight"
              value={form.weight}
              onChange={handleChange}
              placeholder="e.g. 65"
              min="2"
              max="400"
              step="0.1"
              required
            />
          </div>
        </div>

        <div className="bmi-preview">
          <div>
            <span>Your calculated BMI</span>
            <strong>{bmi ?? "--"}</strong>
            <small>{bmiCategory}</small>
          </div>
          <span>Automatically calculated from height and weight</span>
        </div>

        <div className="prediction-section-heading">
          <div>
            <span className="section-number">03</span>
            <h2>Medical Information</h2>
          </div>
          <p>Enter your latest available readings.</p>
        </div>

        <div className="prediction-fields-grid">
          <div className="prediction-field">
            <label>Systolic Blood Pressure (mmHg) *</label>
            <input
              type="number"
              name="systolic"
              value={form.systolic}
              onChange={handleChange}
              placeholder="e.g. 120"
              required
            />
          </div>

          <div className="prediction-field">
            <label>Diastolic Blood Pressure (mmHg) *</label>
            <input
              type="number"
              name="diastolic"
              value={form.diastolic}
              onChange={handleChange}
              placeholder="e.g. 80"
              required
            />
          </div>

          <div className="prediction-field">
            <label>Blood Glucose (mg/dL) *</label>
            <input
              type="number"
              name="glucose"
              value={form.glucose}
              onChange={handleChange}
              placeholder="Fasting reading"
              required
            />
          </div>

          <div className="prediction-field">
            <label>Total Cholesterol (mg/dL) *</label>
            <input
              type="number"
              name="cholesterol"
              value={form.cholesterol}
              onChange={handleChange}
              placeholder="e.g. 180"
              required
            />
          </div>

          <div className="prediction-field">
            <label>Heart Rate (BPM) *</label>
            <input
              type="number"
              name="heartRate"
              value={form.heartRate}
              onChange={handleChange}
              placeholder="e.g. 72"
              required
            />
          </div>
        </div>

        <div className="prediction-section-heading">
          <div>
            <span className="section-number">04</span>
            <h2>Lifestyle Information</h2>
          </div>
        </div>

        <div className="prediction-fields-grid">
          <div className="prediction-field">
            <label>Smoking Habits</label>
            <select name="smoking" value={form.smoking} onChange={handleChange}>
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </div>

          <div className="prediction-field">
            <label>Physical Activity</label>
            <select name="activity" value={form.activity} onChange={handleChange}>
              <option value="low">Low</option>
              <option value="moderate">Moderate</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="prediction-field">
            <label>Sleep Duration (hours)</label>
            <input
              type="number"
              name="sleep"
              value={form.sleep}
              onChange={handleChange}
              min="0"
              max="24"
              step="0.5"
            />
          </div>

          <div className="prediction-field">
            <label>Daily Water Intake (litres)</label>
            <input
              type="number"
              name="water"
              value={form.water}
              onChange={handleChange}
              min="0"
              max="20"
              step="0.5"
            />
          </div>

          <div className="prediction-field">
            <label>Family History of Diabetes</label>
            <select
              name="familyDiabetes"
              value={form.familyDiabetes}
              onChange={handleChange}
            >
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </div>

          <div className="prediction-field">
            <label>Family History of Heart Disease</label>
            <select
              name="familyHeartDisease"
              value={form.familyHeartDisease}
              onChange={handleChange}
            >
              <option value="no">No</option>
              <option value="yes">Yes</option>
            </select>
          </div>
        </div>

        {error && <div className="prediction-error">{error}</div>}

        <div className="prediction-actions">
          <button type="button" className="reset-btn" onClick={resetForm}>
            Reset Form
          </button>
          <button type="submit" className="predict-btn">
            Generate Health Assessment →
          </button>
        </div>
      </form>

      {result && (
        <section className="prediction-results" id="prediction-report">
          <div className="prediction-section-heading">
            <div>
              <span className="section-number">05</span>
              <h2>Your Assessment Results</h2>
            </div>
            <button
              className="print-btn"
              type="button"
              onClick={() => window.print()}
            >
              🖨 Print Report
            </button>
          </div>

          <div className="result-main-card">
            <div className="result-score">
              <span>Screening Score</span>
              <strong>{result.score}</strong>
              <small>Out of 100</small>
            </div>

            <div className="result-description">
              <span className={`risk-badge ${riskClass(result.risk)}`}>
                {result.risk} Risk
              </span>
              <h2>{assessmentNames[result.type]}</h2>
              <p>
                Your educational screening estimate is {result.risk.toLowerCase()}.
                This score is based on the entered indicators and the
                transparent rules in this demonstration.
              </p>
              <small>Assessment date: {result.date}</small>
            </div>
          </div>

          <div className="result-indicators">
            <div className="result-indicator">
              <span>BMI</span>
              <strong>{result.bmi}</strong>
              <small>{result.bmiCategory}</small>
            </div>

            <div className="result-indicator">
              <span>Blood Pressure</span>
              <strong>{result.readings.bloodPressure}</strong>
              <small>mmHg</small>
            </div>

            <div className="result-indicator">
              <span>Glucose</span>
              <strong>{result.readings.glucose}</strong>
              <small>mg/dL</small>
            </div>

            <div className="result-indicator">
              <span>Cholesterol</span>
              <strong>{result.readings.cholesterol}</strong>
              <small>mg/dL</small>
            </div>

            <div className="result-indicator">
              <span>Heart Rate</span>
              <strong>{result.readings.heartRate}</strong>
              <small>BPM</small>
            </div>
          </div>

          <div className="recommendation-card">
            <h3>Personalized Health Recommendations</h3>
            {result.recommendations.map((recommendation, index) => (
              <div className="recommendation-item" key={index}>
                <span>✓</span>
                <p>{recommendation}</p>
              </div>
            ))}
          </div>

          <p className="medical-disclaimer">
            Important: This is an educational, rule-based screening
            demonstration, not a clinically validated risk calculator,
            AI diagnosis, or substitute for medical advice. Results may
            not reflect your actual health risk. Consult a qualified
            healthcare professional for interpretation and diagnosis.
            If you have severe symptoms or an emergency, seek urgent
            medical care.
          </p>
        </section>
      )}

      <section className="prediction-history">
        <div className="prediction-section-heading">
          <div>
            <span className="section-number">06</span>
            <h2>Recent Assessment History</h2>
          </div>
          <span>{history.length} assessments</span>
        </div>

        {history.length === 0 ? (
          <div className="empty-history">
            <span>📋</span>
            <h3>No assessments yet</h3>
            <p>Complete your first health assessment to see results here.</p>
          </div>
        ) : (
          <div className="history-table-wrapper">
            <table className="history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Assessment</th>
                  <th>Score</th>
                  <th>Risk Level</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>{item.date}</td>
                    <td>{assessmentNames[item.type]}</td>
                    <td>{item.score}/100</td>
                    <td>
                      <span className={`risk-badge ${riskClass(item.risk)}`}>
                        {item.risk}
                      </span>
                    </td>
                    <td>
                      <button
                        className="history-delete"
                        type="button"
                        onClick={() => deleteHistory(item.id)}
                      >
                        Delete
                      </button>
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
