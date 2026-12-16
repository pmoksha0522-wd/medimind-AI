import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  FileText,
  Info,
  Loader2,
  Pill,
  RefreshCw,
  Save,
  Stethoscope,
  Trash2,
  TrendingUp,
  User,
  X
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { DateRangePicker } from "../components/DatePicker";
import "../styles/patientPages.css";
import "../styles/analytics.css";

const API_BASE = "http://localhost:5000/api/health-analysis";

const PRESETS = [
  { days: 7, label: "7 Days" },
  { days: 30, label: "30 Days" },
  { days: 90, label: "90 Days" }
];

const TONE_META = {
  positive: { className: "positive", Icon: CheckCircle2 },
  warning: { className: "warning", Icon: AlertTriangle },
  danger: { className: "danger", Icon: AlertCircle },
  neutral: { className: "neutral", Icon: Info }
};

const pad = (value) => String(value).padStart(2, "0");

const getTodayString = () => {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const shiftDateString = (dateString, deltaDays) => {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
    date.getUTCDate()
  )}`;
};

const parseDateValue = (value) => {
  if (!value) return null;
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatShortDate = (value) => {
  const date = parseDateValue(value);
  if (!date) return "—";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });
};

const formatFullDate = (value) => {
  const date = parseDateValue(value);
  if (!date) return "—";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
};

const formatDateTime = (value) => {
  const date = parseDateValue(value);
  if (!date) return "—";
  const day = date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  });
  return `${day} · ${time}`;
};

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const requestJson = async (url, options = {}) => {
  const response = await fetch(url, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong. Please try again.");
  }
  return data;
};

const riskBadgeClass = (risk) => {
  if (risk === "High") return "mm-badge-red";
  if (risk === "Moderate") return "mm-badge-amber";
  if (risk === "Low") return "mm-badge-green";
  return "mm-badge-slate";
};

const riskIconClass = (risk) => {
  if (risk === "High") return "red";
  if (risk === "Moderate") return "amber";
  if (risk === "Low") return "green";
  return "";
};

const adherenceIconClass = (rate) => {
  if (rate === null || rate === undefined) return "";
  if (rate >= 90) return "green";
  if (rate >= 70) return "amber";
  return "red";
};

const severityBadgeClass = (severity) => {
  if (severity === "severe") return "mm-badge-red";
  if (severity === "moderate") return "mm-badge-amber";
  if (severity === "mild") return "mm-badge-green";
  return "mm-badge-slate";
};

const tooltipStyle = {
  borderRadius: 10,
  border: "1px solid #dce8f2",
  boxShadow: "0 8px 20px rgba(15, 46, 79, 0.1)",
  fontSize: 12,
  color: "#102a43"
};

function InsightsList({ items, compact = false }) {
  if (!Array.isArray(items) || items.length === 0) {
    return <p className="hm-detail-empty">No insights recorded.</p>;
  }

  return (
    <div className={`hm-insight-list ${compact ? "compact" : ""}`}>
      {items.map((item, index) => {
        const meta = TONE_META[item.tone] || TONE_META.neutral;
        const Icon = meta.Icon;
        return (
          <div
            className={`hm-insight-item ${meta.className}`}
            key={`${item.title || "insight"}-${index}`}
          >
            <span className="hm-insight-icon" aria-hidden="true">
              <Icon size={compact ? 14 : 16} />
            </span>
            <div>
              <strong>{item.title}</strong>
              <p>{item.description}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function RecommendationsList({ items }) {
  if (!Array.isArray(items) || items.length === 0) {
    return <p className="hm-detail-empty">No recommendations recorded.</p>;
  }

  return (
    <ul className="hm-recommend-list">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Analytics() {
  const today = getTodayString();
  const defaultRange = useMemo(() => {
    const to = getTodayString();
    return { from: shiftDateString(to, -29), to };
  }, []);

  const [range, setRange] = useState(defaultRange);
  const [activePreset, setActivePreset] = useState(30);

  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [generating, setGenerating] = useState(false);

  const [message, setMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historyFilter, setHistoryFilter] = useState({ from: "", to: "" });
  const [expandedId, setExpandedId] = useState(null);
  const [deletingId, setDeletingId] = useState("");

  const summaryReqRef = useRef(0);
  const historyReqRef = useRef(0);
  const historySectionRef = useRef(null);

  const loadSummary = async (nextRange) => {
    const reqId = ++summaryReqRef.current;
    setLoadingSummary(true);
    setSummaryError("");

    try {
      const params = new URLSearchParams({
        from: nextRange.from,
        to: nextRange.to
      });
      const data = await requestJson(`${API_BASE}/summary?${params.toString()}`, {
        headers: authHeaders()
      });
      if (reqId !== summaryReqRef.current) return;
      setSummary(data.summary || null);
    } catch (err) {
      if (reqId !== summaryReqRef.current) return;
      setSummary(null);
      setSummaryError(
        err.message || "Unable to load health analysis. Please try again."
      );
    } finally {
      if (reqId === summaryReqRef.current) {
        setLoadingSummary(false);
      }
    }
  };

  const loadHistory = async (filterToLoad, silent = false) => {
    const reqId = ++historyReqRef.current;
    if (!silent) {
      setLoadingHistory(true);
    }
    setHistoryError("");

    try {
      const params = new URLSearchParams();
      if (filterToLoad?.from) params.set("from", filterToLoad.from);
      if (filterToLoad?.to) params.set("to", filterToLoad.to);
      const query = params.toString();
      const data = await requestJson(
        `${API_BASE}/history${query ? `?${query}` : ""}`,
        { headers: authHeaders() }
      );
      if (reqId !== historyReqRef.current) return;
      setHistory(data.history || []);
    } catch (err) {
      if (reqId !== historyReqRef.current) return;
      setHistoryError(
        err.message || "Unable to load analysis history. Please try again."
      );
    } finally {
      if (reqId === historyReqRef.current && !silent) {
        setLoadingHistory(false);
      }
    }
  };

  useEffect(() => {
    loadSummary(defaultRange);
    loadHistory({ from: "", to: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyPreset = (days) => {
    const to = getTodayString();
    const from = shiftDateString(to, -(days - 1));
    const nextRange = { from, to };
    setActivePreset(days);
    setRange(nextRange);
    setMessage("");
    setActionError("");
    loadSummary(nextRange);
  };

  const applyCustomRange = (nextRange) => {
    setMessage("");
    setActionError("");
    const from = nextRange?.from || "";
    const to = nextRange?.to || "";

    if (!from || !to) {
      setActionError("Select both a start date and an end date.");
      return;
    }
    if (from > to) {
      setActionError("Start date must be on or before end date.");
      return;
    }

    const selectedRange = { from, to };
    setActivePreset("custom");
    setRange(selectedRange);
    loadSummary(selectedRange);
  };

  const handleGenerate = async () => {
    if (generating || loadingSummary) return;
    setGenerating(true);
    setMessage("");
    setActionError("");

    try {
      const data = await requestJson(API_BASE, {
        method: "POST",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ from: range.from, to: range.to })
      });

      const saved = data.analysis;
      setMessage(
        `Health analysis for ${formatFullDate(range.from)} – ${formatFullDate(
          range.to
        )} saved to your history.`
      );

      setHistoryFilter({ from: "", to: "" });
      await loadHistory({ from: "", to: "" }, true);
      if (saved?._id) setExpandedId(String(saved._id));

      if (historySectionRef.current?.scrollIntoView) {
        setTimeout(() => {
          historySectionRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start"
          });
        }, 60);
      }
    } catch (err) {
      setActionError(
        err.message || "Unable to save health analysis. Please try again."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleApplyHistoryRange = (nextRange) => {
    const from = nextRange?.from || "";
    const to = nextRange?.to || "";

    if (from && to && from > to) {
      setHistoryError("Start date must be on or before end date.");
      return;
    }

    const nextFilter = { from, to };
    setHistoryFilter(nextFilter);
    loadHistory(nextFilter);
  };

  const clearHistoryFilter = () => {
    setHistoryFilter({ from: "", to: "" });
    loadHistory({ from: "", to: "" });
  };

  const handleDeleteAnalysis = async (id) => {
    if (deletingId) return;
    const confirmed = window.confirm(
      "Delete this saved health analysis? This cannot be undone."
    );
    if (!confirmed) return;

    setDeletingId(id);
    setMessage("");
    setActionError("");

    try {
      await requestJson(`${API_BASE}/${id}`, {
        method: "DELETE",
        headers: authHeaders()
      });
      if (expandedId === id) setExpandedId(null);
      setMessage("Saved health analysis deleted successfully.");
      await loadHistory(historyFilter, true);
    } catch (err) {
      setActionError(
        err.message || "Unable to delete health analysis. Please try again."
      );
    } finally {
      setDeletingId("");
    }
  };

  const metrics = summary?.metrics || {};
  const profile = summary?.profile || {};
  const prediction = summary?.prediction || { trend: [], latest: null };
  const symptoms = summary?.symptoms || { trend: [], latest: null };
  const reminders = summary?.reminders || { trend: [] };
  const reports = summary?.reports || { recent: [] };
  const insights = summary?.insights || [];
  const recommendations = summary?.recommendations || [];

  const predictionChartData = useMemo(
    () =>
      (prediction.trend || []).map((item) => ({
        ...item,
        displayDate: formatShortDate(item.date),
        score: item.averageScore
      })),
    [prediction.trend]
  );

  const symptomChartData = useMemo(
    () =>
      (symptoms.trend || []).map((item) => ({
        ...item,
        displayDate: formatShortDate(item.date)
      })),
    [symptoms.trend]
  );

  const doseChartData = useMemo(
    () =>
      (reminders.trend || []).map((item) => ({
        ...item,
        displayDate: formatShortDate(item.date)
      })),
    [reminders.trend]
  );

  const hasSevereSymptoms = symptomChartData.some((item) => item.severe > 0);
  const hasHistoryFilter = Boolean(historyFilter.from || historyFilter.to);
  const latestPrediction = prediction.latest;
  const latestSymptom = symptoms.latest;

  const readingChips = [];
  if (latestPrediction) {
    const readings = latestPrediction.readings || {};
    if (readings.bloodPressure) {
      readingChips.push({
        label: "BP",
        value: `${readings.bloodPressure} mmHg`
      });
    }
    if (readings.glucose !== undefined && readings.glucose !== null) {
      readingChips.push({ label: "Glucose", value: `${readings.glucose} mg/dL` });
    }
    if (readings.cholesterol !== undefined && readings.cholesterol !== null) {
      readingChips.push({
        label: "Cholesterol",
        value: `${readings.cholesterol} mg/dL`
      });
    }
    if (readings.heartRate !== undefined && readings.heartRate !== null) {
      readingChips.push({
        label: "Heart Rate",
        value: `${readings.heartRate} bpm`
      });
    }
  }

  return (
    <div className="mm-patient-page analytics-page">
      <header className="mm-page-header">
        <div className="mm-page-header-copy">
          <p className="mm-eyebrow">YOUR HEALTH JOURNEY</p>
          <h1 className="mm-page-title">Health Analysis</h1>
          <p className="mm-page-subtitle">
            Review insights from your assessments, symptoms, medicines, reports,
            and saved health records in one connected dashboard.
          </p>
        </div>

        <span className="mm-page-badge">
          <Activity size={15} aria-hidden="true" />
          Connected Health Records
        </span>
      </header>

      {(message || actionError) && (
        <div className="hm-alerts">
          {actionError && (
            <div className="mm-alert mm-alert-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <p>{actionError}</p>
            </div>
          )}
          {message && (
            <div className="mm-alert mm-alert-success" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              <p>{message}</p>
            </div>
          )}
        </div>
      )}

      <section className="mm-card hm-range-panel">
        <div className="hm-range-head">
          <div className="hm-range-title">
            <span className="hm-range-icon" aria-hidden="true">
              <Calendar size={18} />
            </span>
            <div>
              <h2>Analysis Period</h2>
              <p>
                {formatFullDate(range.from)} – {formatFullDate(range.to)}
              </p>
            </div>
          </div>

          <div className="hm-presets" role="group" aria-label="Date range presets">
            {PRESETS.map((preset) => (
              <button
                key={preset.days}
                type="button"
                className={`hm-preset ${
                  activePreset === preset.days ? "active" : ""
                }`}
                onClick={() => applyPreset(preset.days)}
                disabled={loadingSummary && activePreset === preset.days}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="hm-range-form">
          <div className="hm-range-fields">
            <DateRangePicker
              id="hm-range-picker"
              value={range}
              max={today}
              requireBoth
              onApply={applyCustomRange}
              onClear={() => applyPreset(30)}
              ariaLabel="Analysis period date range"
              placeholder="Select analysis date range"
            />
          </div>

          <div className="hm-range-actions">
            <button
              type="button"
              className="mm-btn mm-btn-primary"
              onClick={handleGenerate}
              disabled={generating || loadingSummary}
              title="Save a permanent snapshot of this date range to your health history"
            >
              {generating ? (
                <Loader2 size={15} className="mm-spin" aria-hidden="true" />
              ) : (
                <Save size={15} aria-hidden="true" />
              )}
              {generating ? "Saving..." : "Save Analysis"}
            </button>
          </div>
        </div>

        <p className="hm-range-hint">
          Select a date range to update your analysis period. Analysis uses your
          recorded data within the selected dates. Use{" "}
          <strong>Save Analysis</strong> to keep a permanent snapshot in your
          history.
        </p>
      </section>

      {loadingSummary ? (
        <section className="mm-card hm-state-card">
          <div className="mm-loading-state">
            <Loader2 size={26} className="mm-spin" aria-hidden="true" />
            <p>Analyzing your health records...</p>
          </div>
        </section>
      ) : summaryError ? (
        <section className="mm-card hm-state-card">
          <div className="mm-empty">
            <span className="mm-empty-icon hm-error-icon" aria-hidden="true">
              <AlertCircle size={26} />
            </span>
            <h3>Unable to load health analysis</h3>
            <p>{summaryError}</p>
            <button
              type="button"
              className="mm-btn mm-btn-primary"
              onClick={() => loadSummary(range)}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Try Again
            </button>
          </div>
        </section>
      ) : summary ? (
        <>
          <section className="mm-stat-grid" aria-label="Health analysis overview">
            <div className="mm-card mm-stat-card">
              <div className="mm-stat-top">
                <span>Latest Risk Score</span>
                <span
                  className={`mm-stat-icon ${riskIconClass(
                    metrics.latestRiskLevel
                  )}`}
                >
                  <Activity size={18} aria-hidden="true" />
                </span>
              </div>
              <p className="mm-stat-value">
                {metrics.latestRiskScore !== null &&
                metrics.latestRiskScore !== undefined
                  ? metrics.latestRiskScore
                  : "—"}
                {metrics.latestRiskScore !== null &&
                  metrics.latestRiskScore !== undefined && (
                    <span className="hm-stat-unit">/100</span>
                  )}
              </p>
              <p className="mm-stat-note">
                {metrics.latestRiskLevel
                  ? `${metrics.latestRiskLevel} risk · Latest assessment`
                  : "No assessments in this period"}
              </p>
            </div>

            <div className="mm-card mm-stat-card">
              <div className="mm-stat-top">
                <span>Average Risk Score</span>
                <span className="mm-stat-icon">
                  <TrendingUp size={18} aria-hidden="true" />
                </span>
              </div>
              <p className="mm-stat-value">
                {metrics.averageRiskScore !== null &&
                metrics.averageRiskScore !== undefined
                  ? metrics.averageRiskScore
                  : "—"}
                {metrics.averageRiskScore !== null &&
                  metrics.averageRiskScore !== undefined && (
                    <span className="hm-stat-unit">/100</span>
                  )}
              </p>
              <p className="mm-stat-note">
                {metrics.predictionCount || 0}{" "}
                {metrics.predictionCount === 1 ? "assessment" : "assessments"} in
                this period
              </p>
            </div>

            <div className="mm-card mm-stat-card">
              <div className="mm-stat-top">
                <span>Symptoms Logged</span>
                <span
                  className={`mm-stat-icon ${
                    metrics.severeSymptomCount > 0 ? "red" : ""
                  }`}
                >
                  <Stethoscope size={18} aria-hidden="true" />
                </span>
              </div>
              <p className="mm-stat-value">{metrics.symptomCount || 0}</p>
              <p className="mm-stat-note">
                {(metrics.symptomCount || 0) > 0
                  ? `${metrics.severeSymptomCount || 0} severe · ${
                      metrics.unresolvedSymptomCount || 0
                    } unresolved`
                  : "No symptoms logged in this period"}
              </p>
            </div>

            <div className="mm-card mm-stat-card">
              <div className="mm-stat-top">
                <span>Medication Adherence</span>
                <span
                  className={`mm-stat-icon ${adherenceIconClass(
                    metrics.adherenceRate
                  )}`}
                >
                  <Pill size={18} aria-hidden="true" />
                </span>
              </div>
              <p className="mm-stat-value">
                {metrics.adherenceRate !== null &&
                metrics.adherenceRate !== undefined
                  ? `${metrics.adherenceRate}%`
                  : "—"}
              </p>
              <p className="mm-stat-note">
                {(metrics.dosesLogged || 0) > 0
                  ? `${metrics.dosesTaken || 0} taken · ${
                      metrics.dosesMissed || 0
                    } missed · ${metrics.dosesSkipped || 0} skipped`
                  : `${metrics.activeMedicines || 0} active medicine(s), no doses logged`}
              </p>
            </div>
          </section>

          <section className="hm-section">
            <div className="mm-section-heading hm-section-heading">
              <div>
                <h2>Health Records Snapshot</h2>
                <p>
                  Latest connected information from your assessments, symptom
                  records, profile and documents.
                </p>
              </div>
            </div>

            <div className="hm-records-grid">
              <article className="mm-card hm-record-card">
                <div className="hm-record-head">
                  <span className="hm-record-icon" aria-hidden="true">
                    <Activity size={16} />
                  </span>
                  <div className="hm-record-title">
                    <h3>Latest Assessment</h3>
                    <p>
                      {latestPrediction
                        ? formatDateTime(latestPrediction.createdAt)
                        : "No assessment in this period"}
                    </p>
                  </div>
                  {latestPrediction && (
                    <span
                      className={`mm-badge ${riskBadgeClass(
                        latestPrediction.risk
                      )}`}
                    >
                      {latestPrediction.risk} risk
                    </span>
                  )}
                </div>

                {latestPrediction ? (
                  <>
                    <div className="hm-score-row">
                      <div>
                        <strong>
                          {latestPrediction.score}
                          <span>/100</span>
                        </strong>
                        <small>{latestPrediction.assessmentName}</small>
                      </div>
                      {latestPrediction.bmi !== null &&
                        latestPrediction.bmi !== undefined && (
                          <span className="hm-bmi-pill">
                            BMI {latestPrediction.bmi}
                            {latestPrediction.bmiCategory
                              ? ` · ${latestPrediction.bmiCategory}`
                              : ""}
                          </span>
                        )}
                    </div>

                    {latestPrediction.summary && (
                      <p className="hm-record-summary">
                        {latestPrediction.summary}
                      </p>
                    )}

                    {readingChips.length > 0 && (
                      <div className="hm-reading-chips">
                        {readingChips.map((chip) => (
                          <span className="hm-reading-chip" key={chip.label}>
                            <small>{chip.label}</small>
                            <strong>{chip.value}</strong>
                          </span>
                        ))}
                      </div>
                    )}

                    <Link to="/prediction" className="hm-record-link">
                      Open AI Prediction
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <div className="hm-record-empty">
                    <p>
                      Complete an AI health assessment to include risk insights
                      in your analysis.
                    </p>
                    <Link
                      to="/prediction"
                      className="mm-btn mm-btn-secondary mm-btn-sm"
                    >
                      Start an Assessment
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </article>

              <article className="mm-card hm-record-card">
                <div className="hm-record-head">
                  <span className="hm-record-icon" aria-hidden="true">
                    <ClipboardList size={16} />
                  </span>
                  <div className="hm-record-title">
                    <h3>Latest Symptom Record</h3>
                    <p>
                      {latestSymptom
                        ? formatDateTime(latestSymptom.createdAt)
                        : "No symptoms logged in this period"}
                    </p>
                  </div>
                  {latestSymptom && (
                    <span
                      className={`mm-badge ${severityBadgeClass(
                        latestSymptom.severity
                      )}`}
                    >
                      {latestSymptom.severity}
                    </span>
                  )}
                </div>

                {latestSymptom ? (
                  <>
                    <div className="hm-symptom-tags">
                      {(latestSymptom.symptoms || []).map((symptom) => (
                        <span className="hm-symptom-tag" key={symptom}>
                          {symptom}
                        </span>
                      ))}
                    </div>

                    {latestSymptom.description && (
                      <p className="hm-record-summary">
                        {latestSymptom.description}
                      </p>
                    )}

                    {latestSymptom.analysis && (
                      <div className="hm-symptom-analysis">
                        <strong>AI symptom analysis</strong>
                        <p>{latestSymptom.analysis}</p>
                      </div>
                    )}

                    {(latestSymptom.recommendedActions || []).length > 0 && (
                      <ul className="hm-mini-list">
                        {latestSymptom.recommendedActions
                          .slice(0, 3)
                          .map((action, index) => (
                            <li key={`${action}-${index}`}>
                              <CheckCircle2 size={14} aria-hidden="true" />
                              <span>{action}</span>
                            </li>
                          ))}
                      </ul>
                    )}

                    <Link to="/symptoms" className="hm-record-link">
                      Open Symptom Checker
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </>
                ) : (
                  <div className="hm-record-empty">
                    <p>
                      Log symptoms to see possible conditions, urgency, and
                      recommendations connected here.
                    </p>
                    <Link
                      to="/symptoms"
                      className="mm-btn mm-btn-secondary mm-btn-sm"
                    >
                      Open Symptom Checker
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  </div>
                )}
              </article>

              <article className="mm-card hm-record-card">
                <div className="hm-record-head">
                  <span className="hm-record-icon" aria-hidden="true">
                    <User size={16} />
                  </span>
                  <div className="hm-record-title">
                    <h3>Health Profile &amp; Reports</h3>
                    <p>Patient details and stored medical documents</p>
                  </div>
                </div>

                <div className="hm-profile-block">
                  <div className="hm-profile-top">
                    <div>
                      <strong>{profile.name || "Patient"}</strong>
                      <p>
                        {[
                          profile.age !== null && profile.age !== undefined
                            ? `${profile.age} yrs`
                            : null,
                          profile.gender || null,
                          profile.bloodGroup
                            ? `Blood group ${profile.bloodGroup}`
                            : null
                        ]
                          .filter(Boolean)
                          .join(" · ") || "Basic profile details not added"}
                      </p>
                    </div>
                    <span className="hm-profile-percent">
                      {metrics.profileCompletion || 0}%
                    </span>
                  </div>
                  <div
                    className="hm-progress"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={metrics.profileCompletion || 0}
                    aria-label="Profile completion"
                  >
                    <div
                      className="hm-progress-fill"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(0, Number(metrics.profileCompletion) || 0)
                        )}%`
                      }}
                    />
                  </div>
                  <p className="hm-profile-note">
                    {profile.allergies || profile.medicalConditions
                      ? [profile.allergies ? `Allergies: ${profile.allergies}` : "", profile.medicalConditions ? `Conditions: ${profile.medicalConditions}` : ""]
                          .filter(Boolean)
                          .join(" · ")
                      : "Complete your profile with allergies, conditions, and emergency contact for richer analysis."}
                  </p>
                </div>

                <div className="hm-report-summary">
                  <div className="hm-report-summary-head">
                    <FileText size={15} aria-hidden="true" />
                    <span>
                      <strong>{reports.total || 0}</strong> medical report(s) in
                      this period
                    </span>
                  </div>

                  {(reports.recent || []).length > 0 ? (
                    <ul className="hm-report-list">
                      {(reports.recent || []).map((report) => (
                        <li key={report._id}>
                          <span className="hm-report-title">
                            {report.title}
                          </span>
                          <span className="hm-report-meta">
                            {report.reportTypeLabel} ·{" "}
                            {formatFullDate(report.reportDate)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="hm-record-muted">
                      No medical reports dated in this period.
                    </p>
                  )}

                  <Link to="/reports" className="hm-record-link">
                    Manage Reports
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </div>
          </section>

          <section className="hm-section">
            <div className="mm-section-heading hm-section-heading">
              <div>
                <h2>Health Trends</h2>
                <p>
                  Graphical trends generated from your records in the selected
                  period.
                </p>
              </div>
            </div>

            <div className="hm-charts-grid">
              <article className="mm-card hm-chart-card">
                <div className="hm-chart-head">
                  <div>
                    <h3>Assessment Risk Trend</h3>
                    <p>Daily average risk score (0–100)</p>
                  </div>
                </div>

                {predictionChartData.length > 0 ? (
                  <div className="hm-chart-area">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={predictionChartData}
                        margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e7f0f8"
                        />
                        <XAxis
                          dataKey="displayDate"
                          tick={{ fontSize: 11, fill: "#5b7186" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[0, 100]}
                          ticks={[0, 25, 50, 75, 100]}
                          tick={{ fontSize: 11, fill: "#5b7186" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          labelFormatter={(label) => `Date: ${label}`}
                          formatter={(value) => [`${value}/100`, "Risk score"]}
                        />
                        <Line
                          type="monotone"
                          dataKey="score"
                          stroke="#1b5f9c"
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: "#1b5f9c", strokeWidth: 0 }}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="hm-chart-empty">
                    <span className="hm-chart-empty-icon" aria-hidden="true">
                      <TrendingUp size={20} />
                    </span>
                    <p>
                      No health assessments in this period. Complete an
                      assessment in AI Prediction to see your risk trend.
                    </p>
                    <Link
                      to="/prediction"
                      className="mm-btn mm-btn-secondary mm-btn-sm"
                    >
                      Go to AI Prediction
                    </Link>
                  </div>
                )}
              </article>

              <article className="mm-card hm-chart-card">
                <div className="hm-chart-head">
                  <div>
                    <h3>Symptom Records Trend</h3>
                    <p>Symptom records logged over time</p>
                  </div>
                </div>

                {symptomChartData.length > 0 ? (
                  <div className="hm-chart-area">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={symptomChartData}
                        margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e7f0f8"
                        />
                        <XAxis
                          dataKey="displayDate"
                          tick={{ fontSize: 11, fill: "#5b7186" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#5b7186" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          cursor={{ fill: "rgba(27, 95, 156, 0.06)" }}
                        />
                        {hasSevereSymptoms && (
                          <Legend
                            iconType="circle"
                            iconSize={8}
                            wrapperStyle={{ fontSize: 11, color: "#5b7186" }}
                          />
                        )}
                        <Bar
                          dataKey="count"
                          name="Records"
                          fill="#3a86c8"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={30}
                        />
                        {hasSevereSymptoms && (
                          <Bar
                            dataKey="severe"
                            name="Severe"
                            fill="#b42318"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={30}
                          />
                        )}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="hm-chart-empty">
                    <span className="hm-chart-empty-icon" aria-hidden="true">
                      <Stethoscope size={20} />
                    </span>
                    <p>
                      No symptom records logged in this period. Use the Symptom
                      Checker to start tracking.
                    </p>
                    <Link
                      to="/symptoms"
                      className="mm-btn mm-btn-secondary mm-btn-sm"
                    >
                      Open Symptom Checker
                    </Link>
                  </div>
                )}
              </article>

              <article className="mm-card hm-chart-card wide">
                <div className="hm-chart-head">
                  <div>
                    <h3>Medication Dose Outcomes</h3>
                    <p>Logged doses by outcome in the selected period</p>
                  </div>
                </div>

                {doseChartData.length > 0 ? (
                  <div className="hm-chart-area">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={doseChartData}
                        margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e7f0f8"
                        />
                        <XAxis
                          dataKey="displayDate"
                          tick={{ fontSize: 11, fill: "#5b7186" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#5b7186" }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          cursor={{ fill: "rgba(27, 95, 156, 0.06)" }}
                        />
                        <Legend
                          iconType="circle"
                          iconSize={8}
                          wrapperStyle={{ fontSize: 11, color: "#5b7186" }}
                        />
                        <Bar
                          dataKey="taken"
                          name="Taken"
                          fill="#12724f"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={28}
                        />
                        <Bar
                          dataKey="missed"
                          name="Missed"
                          fill="#b42318"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={28}
                        />
                        <Bar
                          dataKey="skipped"
                          name="Skipped"
                          fill="#b54708"
                          radius={[4, 4, 0, 0]}
                          maxBarSize={28}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="hm-chart-empty">
                    <span className="hm-chart-empty-icon" aria-hidden="true">
                      <Pill size={20} />
                    </span>
                    <p>
                      No dose outcomes logged in this period. Mark doses in
                      Medicine Reminders to track adherence here.
                    </p>
                    <Link
                      to="/reminders"
                      className="mm-btn mm-btn-secondary mm-btn-sm"
                    >
                      Open Medicine Reminders
                    </Link>
                  </div>
                )}
              </article>
            </div>
          </section>

          <section className="hm-section">
            <div className="mm-section-heading hm-section-heading">
              <div>
                <h2>Insights &amp; Recommendations</h2>
                <p>
                  Understandable takeaways generated from your health records
                  for the selected period.
                </p>
              </div>
            </div>

            <div className="hm-insights-grid">
              <article className="mm-card hm-panel">
                <div className="hm-panel-head">
                  <span className="hm-panel-icon" aria-hidden="true">
                    <Activity size={16} />
                  </span>
                  <h3>Health Insights</h3>
                </div>
                <InsightsList items={insights} />
              </article>

              <article className="mm-card hm-panel">
                <div className="hm-panel-head">
                  <span className="hm-panel-icon" aria-hidden="true">
                    <CheckCircle2 size={16} />
                  </span>
                  <h3>Recommended Next Steps</h3>
                </div>
                <RecommendationsList items={recommendations} />
              </article>
            </div>
          </section>
        </>
      ) : null}

      <section
        className="mm-card hm-history-panel"
        ref={historySectionRef}
        id="health-analysis-history"
      >
        <div className="mm-section-heading hm-history-heading">
          <div>
            <h2>Previous Health Analyses</h2>
            <p>
              Saved analysis snapshots stored permanently in your account.
            </p>
          </div>
          <span className="mm-badge mm-badge-blue">
            {history.length} saved
          </span>
        </div>

        <div className="hm-history-filter">
          <div className="hm-filter-field">
            <label className="mm-label" htmlFor="hm-history-range">
              History date range
            </label>
            <DateRangePicker
              id="hm-history-range"
              value={historyFilter}
              max={today}
              requireBoth={false}
              onApply={handleApplyHistoryRange}
              onClear={clearHistoryFilter}
              ariaLabel="Filter saved analyses by date range"
              placeholder="All saved analyses"
            />
          </div>
        </div>

        {historyError && (
          <div className="mm-alert mm-alert-error hm-history-error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <p>{historyError}</p>
            <button
              type="button"
              className="mm-btn mm-btn-secondary mm-btn-sm hm-inline-btn"
              onClick={() => loadHistory(historyFilter)}
            >
              Retry
            </button>
          </div>
        )}

        {loadingHistory ? (
          <div className="mm-loading-state">
            <Loader2 size={24} className="mm-spin" aria-hidden="true" />
            <p>Loading saved health analyses...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="mm-empty">
            <span className="mm-empty-icon" aria-hidden="true">
              <ClipboardList size={26} />
            </span>
            <h3>
              {hasHistoryFilter
                ? "No saved analyses in this date filter"
                : "No saved health analyses yet"}
            </h3>
            <p>
              {hasHistoryFilter
                ? "Try a different date range or reset the history filter to see all saved snapshots."
                : "Choose an analysis period above and click Save Analysis to store a permanent snapshot in your history."}
            </p>
            {hasHistoryFilter && (
              <button
                type="button"
                className="mm-btn mm-btn-primary"
                onClick={clearHistoryFilter}
              >
                <X size={15} aria-hidden="true" />
                Reset History Filter
              </button>
            )}
          </div>
        ) : (
          <div className="hm-history-list">
            {history.map((item) => {
              const itemMetrics = item.metrics || {};
              const isExpanded = expandedId === item._id;
              const isDeleting = deletingId === item._id;

              return (
                <article
                  className={`hm-history-item ${
                    isExpanded ? "expanded" : ""
                  }`}
                  key={item._id}
                >
                  <div className="hm-history-item-head">
                    <div className="hm-history-main">
                      <div className="hm-history-title-row">
                        <strong>
                          {formatFullDate(item.periodStart)} –{" "}
                          {formatFullDate(item.periodEnd)}
                        </strong>
                        <span className="mm-badge mm-badge-blue">
                          Saved snapshot
                        </span>
                        {itemMetrics.latestRiskLevel && (
                          <span
                            className={`mm-badge ${riskBadgeClass(
                              itemMetrics.latestRiskLevel
                            )}`}
                          >
                            {itemMetrics.latestRiskLevel} risk
                          </span>
                        )}
                      </div>

                      <p className="hm-history-meta">
                        <Calendar size={13} aria-hidden="true" />
                        Generated{" "}
                        {formatDateTime(item.generatedAt || item.createdAt)}
                      </p>

                      <div className="hm-history-chips">
                        <span>
                          <Activity size={13} aria-hidden="true" />
                          Risk{" "}
                          {itemMetrics.latestRiskScore !== null &&
                          itemMetrics.latestRiskScore !== undefined
                            ? `${itemMetrics.latestRiskScore}/100`
                            : "—"}
                        </span>
                        <span>
                          <ClipboardList size={13} aria-hidden="true" />
                          {itemMetrics.symptomCount || 0} symptom(s)
                        </span>
                        <span>
                          <Pill size={13} aria-hidden="true" />
                          {itemMetrics.adherenceRate !== null &&
                          itemMetrics.adherenceRate !== undefined
                            ? `${itemMetrics.adherenceRate}% adherence`
                            : "No doses logged"}
                        </span>
                        <span>
                          <FileText size={13} aria-hidden="true" />
                          {itemMetrics.reportCount || 0} report(s)
                        </span>
                      </div>
                    </div>

                    <div className="hm-history-actions">
                      <button
                        type="button"
                        className="mm-btn mm-btn-secondary mm-btn-sm"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : item._id)
                        }
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? (
                          <ChevronUp size={14} aria-hidden="true" />
                        ) : (
                          <ChevronDown size={14} aria-hidden="true" />
                        )}
                        {isExpanded ? "Hide Details" : "View Details"}
                      </button>
                      <button
                        type="button"
                        className="mm-btn mm-btn-danger mm-btn-sm mm-btn-icon"
                        title="Delete saved analysis"
                        aria-label={`Delete saved analysis from ${formatFullDate(
                          item.periodStart
                        )} to ${formatFullDate(item.periodEnd)}`}
                        onClick={() => handleDeleteAnalysis(item._id)}
                        disabled={isDeleting}
                      >
                        {isDeleting ? (
                          <Loader2
                            size={14}
                            className="mm-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Trash2 size={14} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="hm-history-details">
                      <div className="hm-detail-stats">
                        <div className="hm-detail-stat">
                          <span>Risk Score</span>
                          <strong>
                            {itemMetrics.latestRiskScore !== null &&
                            itemMetrics.latestRiskScore !== undefined
                              ? `${itemMetrics.latestRiskScore}/100`
                              : "—"}
                          </strong>
                          <small>
                            {itemMetrics.latestRiskLevel
                              ? `${itemMetrics.latestRiskLevel} risk`
                              : "No assessment"}
                          </small>
                        </div>
                        <div className="hm-detail-stat">
                          <span>Symptoms</span>
                          <strong>{itemMetrics.symptomCount || 0}</strong>
                          <small>
                            {itemMetrics.severeSymptomCount || 0} severe ·{" "}
                            {itemMetrics.unresolvedSymptomCount || 0} unresolved
                          </small>
                        </div>
                        <div className="hm-detail-stat">
                          <span>Adherence</span>
                          <strong>
                            {itemMetrics.adherenceRate !== null &&
                            itemMetrics.adherenceRate !== undefined
                              ? `${itemMetrics.adherenceRate}%`
                              : "—"}
                          </strong>
                          <small>
                            {itemMetrics.dosesTaken || 0} taken ·{" "}
                            {itemMetrics.dosesMissed || 0} missed ·{" "}
                            {itemMetrics.dosesSkipped || 0} skipped
                          </small>
                        </div>
                        <div className="hm-detail-stat">
                          <span>Documents</span>
                          <strong>{itemMetrics.reportCount || 0}</strong>
                          <small>reports in period</small>
                        </div>
                      </div>

                      <div className="hm-history-detail-grid">
                        <div className="hm-detail-section">
                          <h4>Health Insights</h4>
                          <InsightsList items={item.insights} compact />
                        </div>
                        <div className="hm-detail-section">
                          <h4>Recommended Next Steps</h4>
                          <RecommendationsList items={item.recommendations} />
                        </div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
