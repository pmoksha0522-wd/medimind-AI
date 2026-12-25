import { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Brain,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ClipboardList,
  Heart,
  Info,
  Loader2,
  Search,
  ShieldCheck,
  Stethoscope,
  Trash2,
  TrendingUp,
  Zap
} from "lucide-react";
import "../styles/patientPages.css";
import "../styles/symptoms.css";

const symptomsList = [
  "Headache", "Fever", "Cough", "Fatigue", "Body pain",
  "Sore throat", "Nausea", "Dizziness", "Shortness of breath",
  "Chills", "Rash", "Joint pain", "Muscle ache", "Weakness",
  "Stomach pain", "Vomiting", "Constipation", "Diarrhea", "Loss of appetite",
  "Difficulty sleeping", "Anxiety", "Depression"
];

const API_URL = "http://localhost:5000/api/symptoms";
const durationOptions = ["Today", "1 day", "2-3 days", "4-7 days", "More than a week"];

const authHeaders = () => ({
  Authorization: `Bearer ${localStorage.getItem("token")}`
});

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric"
  });
};

const formatTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit"
  });
};

const formatDateTime = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString();
};

const urgencyMeta = (urgency) => {
  if (urgency === "high") {
    return { label: "High urgency", className: "mm-badge-red" };
  }
  if (urgency === "moderate") {
    return { label: "Moderate urgency", className: "mm-badge-amber" };
  }
  return { label: "Low urgency", className: "mm-badge-green" };
};

const likelihoodClass = (likelihood) => {
  const key = String(likelihood || "").toLowerCase();
  if (key.startsWith("higher")) return "mm-badge-red";
  if (key.startsWith("moderate")) return "mm-badge-amber";
  return "mm-badge-slate";
};

const analysisFromRecord = (record) => ({
  symptoms: record.symptoms || [],
  aiPrediction: record.aiPrediction || "",
  recommendedActions: record.recommendedActions || [],
  possibleConditions: record.possibleConditions || [],
  urgency: record.analysisUrgency || "low",
  checkerResult: record.checkerResult || "",
  saved: true
});

const likelihoodPercent = (likelihood) => {
  const key = String(likelihood || "").toLowerCase();
  if (key.startsWith("high")) return 85;
  if (key.startsWith("moderate")) return 55;
  if (key.startsWith("low")) return 25;
  return 40;
};

function AnalysisContent({ analysis }) {
  const meta = urgencyMeta(analysis.urgency);

  const urgencyConfig = {
    high:     { bg: "sym-urgency-high",     icon: <AlertTriangle size={22} />, tip: "Seek medical attention soon." },
    moderate: { bg: "sym-urgency-moderate", icon: <Activity size={22} />,      tip: "Monitor closely and consult a doctor if symptoms worsen." },
    low:      { bg: "sym-urgency-low",      icon: <ShieldCheck size={22} />,   tip: "Rest and self-care are likely sufficient. Consult a doctor if unsure." },
  };
  const uc = urgencyConfig[analysis.urgency] || urgencyConfig.low;

  return (
    <div className="sym-analysis-content">

      {/* ── Urgency banner ── */}
      <div className={`sym-urgency-banner ${uc.bg}`}>
        <span className="sym-urgency-icon">{uc.icon}</span>
        <div className="sym-urgency-body">
          <span className="sym-urgency-label">{meta.label}</span>
          <p className="sym-urgency-tip">{uc.tip}</p>
        </div>
        {analysis.symptoms?.length > 0 && (
          <span className="sym-urgency-count">
            {analysis.symptoms.length} symptom{analysis.symptoms.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* ── AI summary ── */}
      <div className="sym-ai-summary">
        <div className="sym-ai-summary-head">
          <Brain size={16} />
          <span>AI Assessment</span>
        </div>
        <p>{analysis.aiPrediction}</p>
      </div>

      {/* ── Possible conditions ── */}
      {Array.isArray(analysis.possibleConditions) && analysis.possibleConditions.length > 0 && (
        <div className="sym-analysis-block">
          <h4><Heart size={14} /> Possible conditions to discuss</h4>
          <div className="sym-conditions">
            {analysis.possibleConditions.map((condition, index) => {
              const pct = likelihoodPercent(condition.likelihood);
              const barClass = condition.likelihood?.toLowerCase().startsWith("high")
                ? "sym-bar-high"
                : condition.likelihood?.toLowerCase().startsWith("moderate")
                ? "sym-bar-moderate"
                : "sym-bar-low";
              return (
                <div className="sym-condition" key={`${condition.name}-${index}`}>
                  <div className="sym-condition-top">
                    <strong>{condition.name}</strong>
                    <span className={`mm-badge ${likelihoodClass(condition.likelihood)}`}>
                      {condition.likelihood} likelihood
                    </span>
                  </div>
                  <div className="sym-likelihood-bar">
                    <div className={`sym-likelihood-fill ${barClass}`} style={{ width: `${pct}%` }} />
                  </div>
                  {condition.note && <p>{condition.note}</p>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Recommended actions ── */}
      {Array.isArray(analysis.recommendedActions) && analysis.recommendedActions.length > 0 && (
        <div className="sym-analysis-block">
          <h4><ArrowRight size={14} /> Recommended actions</h4>
          <ul className="sym-actions-list">
            {analysis.recommendedActions.map((action, index) => (
              <li key={index} className="sym-action-item">
                <span className="sym-action-num">{index + 1}</span>
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* ── Disclaimer ── */}
      <p className="sym-analysis-disclaimer">
        <Info size={15} />
        <span>
          This is an educational symptom screening, not a medical diagnosis.
          Consult a qualified healthcare professional for evaluation and care.
        </span>
      </p>
    </div>
  );
}

export default function Symptoms() {
  const [selected, setSelected] = useState([]);
  const [duration, setDuration] = useState("1 day");
  const [severity, setSeverity] = useState("moderate");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [symptoms, setSymptoms] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [analysis, setAnalysis] = useState(null);

  const [filterSeverity, setFilterSeverity] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [selectedHistory, setSelectedHistory] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const savingRef = useRef(false);

  useEffect(() => {
    fetchSymptomHistory();
  }, []);

  const fetchSymptomHistory = async () => {
    try {
      setLoadingHistory(true);
      const response = await axios.get(API_URL, {
        headers: authHeaders()
      });
      if (response.data?.success) {
        setSymptoms(response.data.symptoms || []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load symptom history. Please try again."
      );
    } finally {
      setLoadingHistory(false);
    }
  };

  const clearAnalysis = () => {
    setAnalysis(null);
  };

  function toggle(item) {
    setSelected((previous) =>
      previous.includes(item)
        ? previous.filter((value) => value !== item)
        : [...previous, item]
    );
    setError("");
    clearAnalysis();
  }

  const showSuccess = (message) => {
    setSuccessMessage(message);
    setTimeout(() => setSuccessMessage(""), 4000);
  };

  const handleAnalyze = async () => {
    if (analyzing || loading) return;
    setError("");
    setSuccessMessage("");

    if (selected.length === 0) {
      setError("Please select at least one symptom to analyze.");
      return;
    }

    setAnalyzing(true);
    try {
      const response = await axios.post(
        `${API_URL}/analyze`,
        {
          symptoms: selected,
          duration,
          severity
        },
        { headers: authHeaders() }
      );

      if (!response.data?.success || !response.data.analysis) {
        throw new Error(
          response.data?.message || "Unable to analyze symptoms. Please try again."
        );
      }

      setAnalysis({
        ...response.data.analysis,
        saved: false
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to analyze symptoms. Please check your connection and try again."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (event) => {
    event?.preventDefault();
    if (savingRef.current) return;

    setError("");
    setSuccessMessage("");

    if (selected.length === 0) {
      setError("Please select at least one symptom.");
      return;
    }

    savingRef.current = true;
    setLoading(true);

    try {
      const trimmedNotes = notes.trim();
      const response = await axios.post(
        API_URL,
        {
          symptoms: selected,
          description: trimmedNotes,
          duration,
          severity,
          additionalNotes: trimmedNotes,
          source: "form"
        },
        { headers: authHeaders() }
      );

      if (response.data?.success && response.data.symptom) {
        const savedRecord = response.data.symptom;
        setSymptoms((previous) => [
          savedRecord,
          ...previous.filter((item) => item._id !== savedRecord._id)
        ]);
        setAnalysis(analysisFromRecord(savedRecord));
        setSelected([]);
        setDuration("1 day");
        setSeverity("moderate");
        setNotes("");
        showSuccess(
          response.data.duplicate
            ? "This symptom record is already saved."
            : "Symptom record saved successfully to your health history."
        );
      } else {
        setError(
          response.data?.message ||
            "Failed to save symptom record. Please try again."
        );
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to save symptom record. Please check your connection and try again."
      );
    } finally {
      savingRef.current = false;
      setLoading(false);
    }
  };

  const handleDeleteSymptom = async (symptomId) => {
    if (!window.confirm("Are you sure you want to delete this record?")) return;
    setDeletingId(symptomId);
    setError("");
    try {
      const response = await axios.delete(`${API_URL}/${symptomId}`, {
        headers: authHeaders()
      });
      if (response.data?.success) {
        setSymptoms((previous) =>
          previous.filter((item) => item._id !== symptomId)
        );
        if (selectedHistory === symptomId) setSelectedHistory(null);
        showSuccess("Symptom record deleted successfully.");
      } else {
        setError(response.data?.message || "Failed to delete symptom record.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to delete symptom record."
      );
    } finally {
      setDeletingId(null);
    }
  };

  const filteredSymptoms = symptoms
    .filter((symptom) => {
      const matchesSeverity =
        filterSeverity === "all" || symptom.severity === filterSeverity;
      const term = searchTerm.trim().toLowerCase();
      const matchesSearch =
        term === "" ||
        (symptom.symptoms || []).some((item) =>
          item.toLowerCase().includes(term)
        );
      return matchesSeverity && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sortBy === "severity") {
        const severityOrder = { severe: 0, moderate: 1, mild: 2 };
        return (
          (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3)
        );
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

  const severityDistribution = { mild: 0, moderate: 0, severe: 0 };
  const symptomCounts = {};
  symptoms.forEach((item) => {
    if (severityDistribution[item.severity] !== undefined) {
      severityDistribution[item.severity] += 1;
    }
    (item.symptoms || []).forEach((symptom) => {
      symptomCounts[symptom] = (symptomCounts[symptom] || 0) + 1;
    });
  });
  const mostCommon = Object.entries(symptomCounts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 5)
    .map(([symptom, count]) => ({ symptom, count }));

  const busy = loading || analyzing;

  return (
    <div className="mm-patient-page symptoms-page">
      <header className="sym-hero-banner">
        <img
          className="sym-hero-banner-img"
          src="https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=1400&q=80"
          alt="Doctor reviewing patient health data on a digital screen"
          loading="eager"
        />
        <div className="sym-hero-banner-overlay" />
        <div className="sym-hero-banner-content">
          <div className="sym-hero-icon"><Stethoscope size={28} /></div>
          <div>
            <p className="mm-eyebrow sym-eyebrow">PATIENT HEALTH</p>
            <h1 className="mm-page-title sym-hero-title">Symptom Checker</h1>
            <p className="sym-hero-subtitle">
              Record, track, and understand your symptoms over time with a
              preliminary AI-guided analysis saved to your health history.
            </p>
          </div>
        </div>
        <div className="sym-steps-strip">
          <div className="sym-step-item">
            <img
              src="https://images.unsplash.com/photo-1559757148-5c350d0d3c56?auto=format&fit=crop&w=120&h=120&q=80"
              alt="Select your symptoms"
            />
            <div>
              <strong>1. Pick Symptoms</strong>
              <span>Choose what you're feeling</span>
            </div>
          </div>
          <div className="sym-step-divider" />
          <div className="sym-step-item">
            <img
              src="https://images.unsplash.com/photo-1551190822-a9333d879b1f?auto=format&fit=crop&w=120&h=120&q=80"
              alt="AI analyses your symptoms"
            />
            <div>
              <strong>2. AI Analysis</strong>
              <span>Get a preliminary overview</span>
            </div>
          </div>
          <div className="sym-step-divider" />
          <div className="sym-step-item">
            <img
              src="https://images.unsplash.com/photo-1584820927498-cfe5211fd8bf?auto=format&fit=crop&w=120&h=120&q=80"
              alt="Save your health record"
            />
            <div>
              <strong>3. Save & Track</strong>
              <span>Build your health history</span>
            </div>
          </div>
        </div>
      </header>

      {(error || successMessage) && (
        <div className="sym-alerts">
          {error && (
            <div className="mm-alert mm-alert-error" role="alert">
              <AlertCircle size={18} />
              <p>{error}</p>
            </div>
          )}
          {successMessage && (
            <div className="mm-alert mm-alert-success" role="status">
              <CheckCircle2 size={18} />
              <p>{successMessage}</p>
            </div>
          )}
        </div>
      )}

      <div className="mm-alert mm-alert-info sym-notice">
        <Info size={18} />
        <p>
          This tool records symptoms; it does not diagnose illnesses. Seek
          medical care for concerning symptoms.
        </p>
      </div>

      <div className="sym-workspace">
        <form className="mm-card sym-form-panel" onSubmit={handleSubmit} noValidate>
          <div className="mm-section-heading">
            <div>
              <h2>How are you feeling today?</h2>
              <p>Select all symptoms you are experiencing and add a few details.</p>
            </div>
            <span className="mm-badge mm-badge-blue">
              {selected.length} selected
            </span>
          </div>

          <fieldset className="sym-fieldset" disabled={busy}>
            <div className="sym-picker-label">
              <span className="mm-label">Select your symptoms *</span>
              <span className="sym-picker-hint">
                Click a symptom to add or remove it
              </span>
            </div>

            <div className="sym-symptom-grid">
              {symptomsList.map((item) => {
                const active = selected.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggle(item)}
                    className={`sym-chip ${active ? "active" : ""}`}
                    aria-pressed={active}
                    title={`${active ? "Remove" : "Add"} ${item}`}
                  >
                    {active && <CheckCircle2 size={14} />}
                    {item}
                  </button>
                );
              })}
            </div>

            <div className="sym-selected-summary">
              <Zap size={15} />
              <span>
                {selected.length === 0
                  ? "No symptoms selected yet"
                  : `Selected: ${selected.join(", ")}`}
              </span>
            </div>

            <div className="sym-grid-2">
              <div>
                <label className="mm-label" htmlFor="sym-duration">
                  Duration
                </label>
                <select
                  id="sym-duration"
                  value={duration}
                  onChange={(event) => {
                    setDuration(event.target.value);
                    clearAnalysis();
                  }}
                >
                  {durationOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mm-label" htmlFor="sym-severity">
                  Severity Level
                </label>
                <select
                  id="sym-severity"
                  value={severity}
                  onChange={(event) => {
                    setSeverity(event.target.value);
                    clearAnalysis();
                  }}
                >
                  <option value="mild">Mild - Minor discomfort</option>
                  <option value="moderate">Moderate - Noticeable symptoms</option>
                  <option value="severe">Severe - Significant impact</option>
                </select>
              </div>
            </div>

            <div className="sym-notes-field">
              <label className="mm-label" htmlFor="sym-notes">
                Additional notes
              </label>
              <textarea
                id="sym-notes"
                rows="4"
                maxLength={2000}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Describe any additional details you want your doctor to know..."
              />
            </div>

            <div className="sym-form-actions">
              <button
                type="button"
                className="mm-btn mm-btn-secondary"
                onClick={handleAnalyze}
                disabled={busy || selected.length === 0}
              >
                {analyzing ? (
                  <>
                    <Loader2 size={16} className="mm-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Stethoscope size={16} />
                    Analyze Symptoms
                  </>
                )}
              </button>
              <button
                type="submit"
                className="mm-btn mm-btn-primary"
                disabled={busy || selected.length === 0}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="mm-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    Save Symptom Record
                  </>
                )}
              </button>
            </div>
          </fieldset>
        </form>

        <aside className="mm-card sym-analysis-panel">
          <div className="sym-analysis-panel-header">
            <div className="sym-analysis-panel-title">
              <div className="sym-analysis-panel-icon">
                <Brain size={20} />
              </div>
              <div>
                <h2>AI Symptom Analysis</h2>
                <p>Preliminary possibilities and recommended actions.</p>
              </div>
            </div>
            {analysis && (
              <span className={`mm-badge ${analysis.saved ? "mm-badge-green" : "mm-badge-blue"}`}>
                {analysis.saved ? "Saved record" : "Preview"}
              </span>
            )}
          </div>

          {analysis ? (
            <AnalysisContent analysis={analysis} />
          ) : (
            <div className="sym-analysis-empty-state">
              <div className="sym-empty-illustration">
                <div className="sym-empty-pulse" />
                <Stethoscope size={32} />
              </div>
              <h3>No analysis yet</h3>
              <p>Select your symptoms and click <strong>Analyze Symptoms</strong> to get a preliminary AI-guided overview.</p>
              <div className="sym-empty-hints">
                <span><CheckCircle2 size={13} /> Pick symptoms from the list</span>
                <span><Zap size={13} /> Click Analyze Symptoms</span>
                <span><ClipboardList size={13} /> Save to your health history</span>
              </div>
            </div>
          )}
        </aside>
      </div>

      {symptoms.length > 0 && (
        <section className="sym-stats-section">
          <div className="mm-section-heading">
            <div>
              <h2>Your Symptom Overview</h2>
              <p>Summary calculated from your saved symptom records.</p>
            </div>
          </div>

          <div className="mm-stat-grid">
            <div className="mm-card mm-stat-card">
              <div className="mm-stat-top">
                <span>Total Records</span>
                <span className="mm-stat-icon">
                  <ClipboardList size={18} />
                </span>
              </div>
              <p className="mm-stat-value">{symptoms.length}</p>
              <p className="mm-stat-note">Saved symptom entries</p>
            </div>

            <div className="mm-card mm-stat-card">
              <div className="mm-stat-top">
                <span>Severe</span>
                <span className="mm-stat-icon red">
                  <AlertCircle size={18} />
                </span>
              </div>
              <p className="mm-stat-value">{severityDistribution.severe}</p>
              <p className="mm-stat-note">Records marked severe</p>
            </div>

            <div className="mm-card mm-stat-card">
              <div className="mm-stat-top">
                <span>Moderate</span>
                <span className="mm-stat-icon amber">
                  <Activity size={18} />
                </span>
              </div>
              <p className="mm-stat-value">{severityDistribution.moderate}</p>
              <p className="mm-stat-note">Records marked moderate</p>
            </div>

            <div className="mm-card mm-stat-card">
              <div className="mm-stat-top">
                <span>Mild</span>
                <span className="mm-stat-icon green">
                  <CheckCircle2 size={18} />
                </span>
              </div>
              <p className="mm-stat-value">{severityDistribution.mild}</p>
              <p className="mm-stat-note">Records marked mild</p>
            </div>
          </div>

          {mostCommon.length > 0 && (
            <div className="mm-card sym-common-panel">
              <div className="sym-common-head">
                <TrendingUp size={17} />
                <h3>Most Common Symptoms</h3>
              </div>
              <div className="sym-common-list">
                {mostCommon.map((item) => (
                  <div key={item.symptom} className="sym-common-row">
                    <span className="sym-common-name">{item.symptom}</span>
                    <div className="sym-common-bar">
                      <div
                        className="sym-common-fill"
                        style={{
                          width: `${(item.count / symptoms.length) * 100}%`
                        }}
                      />
                    </div>
                    <span className="sym-common-count">{item.count}x</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="mm-card sym-history-panel">
        <div className="mm-section-heading">
          <div>
            <h2>Your Symptom History</h2>
            <p>View previous symptom records and the analysis saved with them.</p>
          </div>
          <span className="mm-badge mm-badge-blue">
            {symptoms.length} record{symptoms.length !== 1 ? "s" : ""}
          </span>
        </div>

        <div className="sym-history-toolbar">
          <div className="sym-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search by symptom name..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Search symptom history"
            />
          </div>

          <select
            value={filterSeverity}
            onChange={(event) => setFilterSeverity(event.target.value)}
            aria-label="Filter by severity"
          >
            <option value="all">All Severities</option>
            <option value="mild">Mild</option>
            <option value="moderate">Moderate</option>
            <option value="severe">Severe</option>
          </select>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Sort symptom history"
          >
            <option value="recent">Most Recent</option>
            <option value="oldest">Oldest First</option>
            <option value="severity">Highest Severity</option>
          </select>
        </div>

        {loadingHistory ? (
          <div className="mm-loading-state">
            <Loader2 size={28} className="mm-spin" />
            <p>Loading symptom history...</p>
          </div>
        ) : filteredSymptoms.length === 0 ? (
          <div className="mm-empty">
            <span className="mm-empty-icon">
              <Stethoscope size={24} />
            </span>
            <h3>No symptom records found</h3>
            <p>
              {searchTerm || filterSeverity !== "all"
                ? "Try adjusting your search or filters."
                : "Start recording your symptoms to build your health history."}
            </p>
          </div>
        ) : (
          <div className="sym-history-list">
            {filteredSymptoms.map((symptom) => {
              const expanded = selectedHistory === symptom._id;
              return (
                <div
                  key={symptom._id}
                  className={`sym-history-item ${expanded ? "expanded" : ""}`}
                >
                  <div
                    className="sym-history-head"
                    role="button"
                    tabIndex={0}
                    aria-expanded={expanded}
                    onClick={() =>
                      setSelectedHistory(expanded ? null : symptom._id)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelectedHistory(expanded ? null : symptom._id);
                      }
                    }}
                  >
                    <div className="sym-history-main">
                      <div className="sym-history-title-row">
                        <strong>{symptom.symptoms.join(", ")}</strong>
                        <span
                          className={`mm-badge ${
                            symptom.severity === "severe"
                              ? "mm-badge-red"
                              : symptom.severity === "moderate"
                                ? "mm-badge-amber"
                                : "mm-badge-green"
                          }`}
                        >
                          {String(symptom.severity || "").toUpperCase()}
                        </span>
                        {symptom.analysisUrgency && (
                          <span
                            className={`mm-badge ${
                              urgencyMeta(symptom.analysisUrgency).className
                            }`}
                          >
                            {urgencyMeta(symptom.analysisUrgency).label}
                          </span>
                        )}
                      </div>
                      <p className="sym-history-meta">
                        <span>
                          <Calendar size={13} />
                          {formatDate(symptom.createdAt)}
                        </span>
                        <span>
                          <Clock size={13} />
                          {symptom.duration}
                        </span>
                        <span>ID: {symptom.recordId || symptom._id}</span>
                      </p>
                      {!expanded &&
                        (symptom.description || symptom.additionalNotes) && (
                          <p className="sym-history-preview">
                            {symptom.description || symptom.additionalNotes}
                          </p>
                        )}
                    </div>

                    <div className="sym-history-actions">
                      <button
                        type="button"
                        className="mm-btn mm-btn-danger mm-btn-sm mm-btn-icon"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleDeleteSymptom(symptom._id);
                        }}
                        disabled={deletingId === symptom._id}
                        title="Delete record"
                        aria-label="Delete symptom record"
                      >
                        {deletingId === symptom._id ? (
                          <Loader2 size={15} className="mm-spin" />
                        ) : (
                          <Trash2 size={15} />
                        )}
                      </button>
                      <span className="sym-expand-icon" aria-hidden="true">
                        {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                      </span>
                    </div>
                  </div>

                  {expanded && (
                    <div className="sym-history-details">
                      <div className="sym-detail-meta">
                        <span>
                          <Calendar size={14} />
                          {formatDate(symptom.createdAt)}
                        </span>
                        <span>
                          <Clock size={14} />
                          {formatTime(symptom.createdAt)}
                        </span>
                        <span>
                          <Activity size={14} />
                          Duration: {symptom.duration}
                        </span>
                        <span>
                          <ClipboardList size={14} />
                          Record ID: {symptom.recordId || symptom._id}
                        </span>
                      </div>

                      {symptom.description && (
                        <div className="sym-detail-field">
                          <strong>Description</strong>
                          <p>{symptom.description}</p>
                        </div>
                      )}

                      {symptom.additionalNotes &&
                        symptom.additionalNotes !== symptom.description && (
                          <div className="sym-detail-field">
                            <strong>Additional notes</strong>
                            <p>{symptom.additionalNotes}</p>
                          </div>
                        )}

                      {symptom.aiPrediction && (
                        <div className="sym-detail-field">
                          <strong>AI symptom analysis</strong>
                          <p>{symptom.aiPrediction}</p>
                        </div>
                      )}

                      {Array.isArray(symptom.possibleConditions) &&
                        symptom.possibleConditions.length > 0 && (
                          <div className="sym-detail-field">
                            <strong>Possible conditions to discuss</strong>
                            <div className="sym-history-conditions">
                              {symptom.possibleConditions.map(
                                (condition, index) => (
                                  <div
                                    key={`${condition.name}-${index}`}
                                    className="sym-history-condition"
                                  >
                                    <span>{condition.name}</span>
                                    <span
                                      className={`mm-badge ${likelihoodClass(
                                        condition.likelihood
                                      )}`}
                                    >
                                      {condition.likelihood}
                                    </span>
                                  </div>
                                )
                              )}
                            </div>
                          </div>
                        )}

                      {Array.isArray(symptom.recommendedActions) &&
                        symptom.recommendedActions.length > 0 && (
                          <div className="sym-detail-field">
                            <strong>Recommended actions</strong>
                            <ul className="sym-actions-list">
                              {symptom.recommendedActions.map(
                                (action, index) => (
                                  <li key={index}>
                                    <CheckCircle2 size={15} />
                                    <span>{action}</span>
                                  </li>
                                )
                              )}
                            </ul>
                          </div>
                        )}

                      {symptom.updatedAt && (
                        <p className="sym-detail-updated">
                          Last updated: {formatDateTime(symptom.updatedAt)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {symptoms.length > 0 && (
          <div className="sym-history-footer">
            Showing {filteredSymptoms.length} of {symptoms.length} record
            {symptoms.length !== 1 ? "s" : ""}
          </div>
        )}
      </section>
    </div>
  );
}
