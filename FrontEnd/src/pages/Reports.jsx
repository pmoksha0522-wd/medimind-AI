import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  Calendar,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Filter,
  FolderOpen,
  Image as ImageIcon,
  Loader2,
  Pencil,
  Pill,
  Plus,
  RefreshCw,
  ScanLine,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  X
} from "lucide-react";
import DatePicker, { getTodayString } from "../components/DatePicker";
import "../styles/patientPages.css";
import "./Reports.css";

const API_URL = "http://localhost:5000/api/reports";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png"
];

const categories = [
  { value: "blood-test", label: "Blood Test" },
  { value: "x-ray", label: "X-Ray" },
  { value: "mri", label: "MRI Scan" },
  { value: "ct-scan", label: "CT Scan" },
  { value: "prescription", label: "Prescription" },
  { value: "other", label: "Other" }
];

const createEmptyForm = () => ({
  title: "",
  reportType: "blood-test",
  description: "",
  reportDate: getTodayString()
});

const authHeaders = () => {
  const token = localStorage.getItem("token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const formatDate = (value, includeTime = false) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const day = date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
  if (!includeTime) return day;
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit"
  });
  return `${day} · ${time}`;
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const getCategoryLabel = (value) =>
  categories.find((item) => item.value === value)?.label || "Other";

const getCategoryIcon = (value) => {
  if (value === "blood-test") return Activity;
  if (value === "x-ray" || value === "mri" || value === "ct-scan") {
    return ScanLine;
  }
  if (value === "prescription") return Pill;
  return FolderOpen;
};

const getFileKind = (report) => {
  const mime = (report.fileMimeType || "").toLowerCase();
  const name = (report.fileName || "").toLowerCase();
  if (mime === "application/pdf" || name.endsWith(".pdf")) return "PDF";
  if (
    mime === "image/jpeg" ||
    mime === "image/png" ||
    name.endsWith(".jpg") ||
    name.endsWith(".jpeg") ||
    name.endsWith(".png")
  ) {
    return "Image";
  }
  return "File";
};

const FileKindIcon = ({ report }) => {
  const isImage = getFileKind(report) === "Image";
  return isImage ? (
    <ImageIcon size={18} aria-hidden="true" />
  ) : (
    <FileText size={18} aria-hidden="true" />
  );
};

function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(createEmptyForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [showUpload, setShowUpload] = useState(false);

  const fileInputRef = useRef(null);
<<<<<<< HEAD
  const uploadPanelRef = useRef(null);
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  const today = getTodayString();

  const loadReports = async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }

      const response = await fetch(API_URL, {
        headers: authHeaders()
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to load reports.");
      }

      setReports(data.reports || []);
      if (!silent) {
        setError("");
      }
    } catch (err) {
      setError(err.message || "Unable to load reports.");
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const stats = useMemo(() => {
    const result = {
      total: reports.length,
      "blood-test": 0,
      "x-ray": 0,
      mri: 0,
      "ct-scan": 0,
      prescription: 0,
      other: 0
    };

    reports.forEach((report) => {
      if (result[report.reportType] !== undefined) {
        result[report.reportType] += 1;
      } else {
        result.other += 1;
      }
    });

    return result;
  }, [reports]);

  const filteredReports = useMemo(() => {
    const query = search.trim().toLowerCase();

    return reports.filter((report) => {
      const matchesSearch =
        !query ||
        (report.title || "").toLowerCase().includes(query) ||
        (report.description || "").toLowerCase().includes(query) ||
        (report.fileName || "").toLowerCase().includes(query);

      const matchesFilter = filter === "all" || report.reportType === filter;

      return matchesSearch && matchesFilter;
    });
  }, [reports, search, filter]);

  const clearFeedback = () => {
    setError("");
    setMessage("");
  };

  const toggleUploadPanel = () => {
    setShowUpload((prev) => !prev);
    clearFeedback();
  };

  const openUploadPanel = () => {
    setShowUpload(true);
    clearFeedback();
<<<<<<< HEAD
    window.requestAnimationFrame(() => {
      uploadPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
=======
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
  };

  const getFile = (file) => {
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      setError("Only PDF, JPG and PNG files are allowed.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("File size must be 10 MB or smaller.");
      return;
    }

    setError("");
    setSelectedFile(file);
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async (event) => {
    event.preventDefault();
    clearFeedback();

    const cleanTitle = form.title.trim();

    if (!selectedFile) {
      setError("Please select a medical report file.");
      return;
    }

    if (!cleanTitle) {
      setError("Report title is required.");
      return;
    }

    if (!form.reportDate) {
      setError("Report date is required.");
      return;
    }

    if (form.reportDate > today) {
      setError("Report date cannot be in the future.");
      return;
    }

    try {
      setUploading(true);

      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("title", cleanTitle);
      formData.append("reportType", form.reportType);
      formData.append("description", form.description.trim());
      formData.append("reportDate", form.reportDate);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: authHeaders(),
        body: formData
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Report upload failed.");
      }

      setMessage("Medical report uploaded successfully!");
      setForm(createEmptyForm());
      setSelectedFile(null);
      setShowUpload(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await loadReports(true);
    } catch (err) {
      setError(err.message || "Report upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const openReport = async (report, download = false) => {
    const key = `${report._id}:${download ? "download" : "view"}`;
    if (busyKey) return;

    try {
      setBusyKey(key);
      clearFeedback();

      const response = await fetch(`${API_URL}/${report._id}/file`, {
        headers: authHeaders()
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(
          data.message ||
            (download ? "Unable to download report." : "Unable to open report.")
        );
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      if (download) {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = report.fileName || report.title || "report";
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        window.open(objectUrl, "_blank", "noopener,noreferrer");
      }

      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch (err) {
      setError(err.message || "Unable to open report.");
    } finally {
      setBusyKey("");
    }
  };

  const startEdit = (report) => {
    clearFeedback();
    setEditingId(report._id);
    setEditForm({
      title: report.title || "",
      reportType: report.reportType || "other",
      description: report.description || "",
      reportDate: report.reportDate
        ? new Date(report.reportDate).toISOString().slice(0, 10)
        : ""
    });
  };

  const cancelEdit = () => {
    if (savingEdit) return;
    setEditingId(null);
    setEditForm({});
  };

  const saveEdit = async (id) => {
    clearFeedback();

    const cleanTitle = (editForm.title || "").trim();
    if (!cleanTitle) {
      setError("Report title is required.");
      return;
    }
    if (cleanTitle.length > 120) {
      setError("Report title must be 120 characters or fewer.");
      return;
    }
    if (editForm.reportDate && editForm.reportDate > today) {
      setError("Report date cannot be in the future.");
      return;
    }
    if ((editForm.description || "").length > 1000) {
      setError("Description must be 1000 characters or fewer.");
      return;
    }

    try {
      setSavingEdit(true);

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...editForm,
          title: cleanTitle,
          description: (editForm.description || "").trim()
        })
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to update report.");
      }

      setEditingId(null);
      setEditForm({});
      setMessage("Report details updated successfully.");
      await loadReports(true);
    } catch (err) {
      setError(err.message || "Unable to update report.");
    } finally {
      setSavingEdit(false);
    }
  };

  const deleteReport = async (report) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${report.title}"? This will also delete its uploaded file.`
    );

    if (!confirmed || deletingId) return;

    try {
      setDeletingId(report._id);
      clearFeedback();

      const response = await fetch(`${API_URL}/${report._id}`, {
        method: "DELETE",
        headers: authHeaders()
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete report.");
      }

      if (editingId === report._id) {
        setEditingId(null);
        setEditForm({});
      }

      setMessage("Report deleted successfully.");
      await loadReports(true);
    } catch (err) {
      setError(err.message || "Unable to delete report.");
    } finally {
      setDeletingId("");
    }
  };

  const hasActiveFilters = Boolean(search.trim()) || filter !== "all";

  return (
    <div className="mm-patient-page reports-page">
      <header className="mm-page-header">
        <div className="mm-page-header-copy">
          <p className="mm-eyebrow">HEALTH RECORDS</p>
          <h1 className="mm-page-title">Medical Reports</h1>
          <p className="mm-page-subtitle">
            Upload, organize and securely manage your medical records in one
            place.
          </p>
        </div>

        <div className="rep-header-actions">
          <span className="mm-page-badge">
            <ShieldCheck size={15} aria-hidden="true" />
            Secure Documents
          </span>
          <button
            type="button"
            className="mm-btn mm-btn-primary"
            onClick={toggleUploadPanel}
            aria-expanded={showUpload}
          >
            {showUpload ? (
              <X size={16} aria-hidden="true" />
            ) : (
              <Plus size={16} aria-hidden="true" />
            )}
            {showUpload ? "Close Upload" : "Upload Report"}
          </button>
        </div>
      </header>

      {(error || message) && (
        <div className="rep-alerts">
          {error && (
            <div className="mm-alert mm-alert-error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <p>{error}</p>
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

      {showUpload && (
<<<<<<< HEAD
        <section ref={uploadPanelRef} className="mm-card rep-upload-panel">
=======
        <section className="mm-card rep-upload-panel">
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
          <div className="mm-section-heading">
            <div>
              <h2>Upload Medical Report</h2>
              <p>Add a new PDF or image document to your health records.</p>
            </div>
            <button
              type="button"
              className="mm-btn mm-btn-ghost mm-btn-icon"
              onClick={toggleUploadPanel}
              aria-label="Close upload form"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>

          <form onSubmit={handleUpload} noValidate>
            <fieldset className="rep-fieldset" disabled={uploading}>
              <div
                className={`rep-dropzone ${dragging ? "drag-active" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!uploading) setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragging(false);
                  if (!uploading) getFile(event.dataTransfer.files?.[0]);
                }}
                onClick={() => {
                  if (!uploading) fileInputRef.current?.click();
                }}
                role="button"
                tabIndex={0}
                aria-label="Choose a medical report file"
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    if (!uploading) fileInputRef.current?.click();
                  }
                }}
              >
                <span className="rep-drop-icon" aria-hidden="true">
                  <Upload size={24} />
                </span>
                <h3>Drag &amp; drop your report here</h3>
                <p>or click to browse files</p>
                <span className="rep-drop-hint">
                  PDF, JPG or PNG · Maximum 10 MB
                </span>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                  hidden
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) getFile(file);
                    if (!file) setSelectedFile(null);
                  }}
                />
              </div>

              {selectedFile && (
                <div className="rep-selected-file">
                  <span className="rep-selected-icon" aria-hidden="true">
                    {selectedFile.type === "application/pdf" ? (
                      <FileText size={18} />
                    ) : (
                      <ImageIcon size={18} />
                    )}
                  </span>
                  <div className="rep-selected-meta">
                    <strong>{selectedFile.name}</strong>
                    <small>{formatFileSize(selectedFile.size)}</small>
                  </div>
                  <button
                    type="button"
                    className="mm-btn mm-btn-danger mm-btn-sm"
                    onClick={removeSelectedFile}
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="rep-form-grid">
                <label className="rep-field rep-field-wide">
                  <span className="mm-label">
                    Report Title <span className="rep-required">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    placeholder="e.g. Complete Blood Count"
                    value={form.title}
                    onChange={(event) =>
                      setForm({ ...form, title: event.target.value })
                    }
                  />
                </label>

                <label className="rep-field">
                  <span className="mm-label">
                    Report Type <span className="rep-required">*</span>
                  </span>
                  <select
                    value={form.reportType}
                    onChange={(event) =>
                      setForm({ ...form, reportType: event.target.value })
                    }
                  >
                    {categories.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="rep-field">
                  <label className="mm-label" htmlFor="rep-report-date">
                    Report Date <span className="rep-required">*</span>
                  </label>
                  <DatePicker
                    id="rep-report-date"
                    value={form.reportDate}
                    onChange={(value) =>
                      setForm({ ...form, reportDate: value })
                    }
                    max={today}
                    placeholder="DD/MM/YYYY"
                    ariaLabel="Report date"
                  />
                </div>

                <label className="rep-field rep-field-full">
                  <span className="mm-label">Description</span>
                  <textarea
                    rows={3}
                    maxLength={1000}
                    placeholder="Enter report details or notes..."
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                  />
                </label>
              </div>

              <div className="rep-form-actions">
                <button
                  type="button"
                  className="mm-btn mm-btn-secondary"
                  onClick={() => setShowUpload(false)}
                  disabled={uploading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="mm-btn mm-btn-primary"
                  disabled={uploading}
                >
                  {uploading ? (
                    <Loader2 size={16} className="mm-spin" aria-hidden="true" />
                  ) : (
                    <Upload size={16} aria-hidden="true" />
                  )}
                  {uploading ? "Uploading..." : "Upload Report"}
                </button>
              </div>
            </fieldset>
          </form>
        </section>
      )}

      <section className="mm-stat-grid" aria-label="Report overview">
        <div className="mm-card mm-stat-card">
          <div className="mm-stat-top">
            <span>Total Reports</span>
            <span className="mm-stat-icon">
              <FileText size={18} aria-hidden="true" />
            </span>
          </div>
          <p className="mm-stat-value">{stats.total}</p>
          <p className="mm-stat-note">Your uploaded medical records</p>
        </div>

        <div className="mm-card mm-stat-card">
          <div className="mm-stat-top">
            <span>Blood Tests</span>
            <span className="mm-stat-icon red">
              <Activity size={18} aria-hidden="true" />
            </span>
          </div>
          <p className="mm-stat-value">{stats["blood-test"]}</p>
          <p className="mm-stat-note">Blood test reports</p>
        </div>

        <div className="mm-card mm-stat-card">
          <div className="mm-stat-top">
            <span>Imaging Reports</span>
            <span className="mm-stat-icon amber">
              <ScanLine size={18} aria-hidden="true" />
            </span>
          </div>
          <p className="mm-stat-value">
            {stats["x-ray"] + stats.mri + stats["ct-scan"]}
          </p>
          <p className="mm-stat-note">X-Ray, MRI and CT scans</p>
        </div>

        <div className="mm-card mm-stat-card">
          <div className="mm-stat-top">
            <span>Prescriptions</span>
            <span className="mm-stat-icon green">
              <Pill size={18} aria-hidden="true" />
            </span>
          </div>
          <p className="mm-stat-value">{stats.prescription}</p>
          <p className="mm-stat-note">Prescription records</p>
        </div>
      </section>

      <section className="mm-card rep-category-panel">
        <div className="mm-section-heading">
          <div>
            <h2>Report Categories</h2>
            <p>Overview of your stored medical records by type</p>
          </div>
          <span className="mm-badge mm-badge-blue">
            {stats.total} {stats.total === 1 ? "record" : "records"}
          </span>
        </div>

        <div className="rep-category-bars">
          {categories.map((category) => {
            const count = stats[category.value] || 0;
            const percentage = stats.total ? (count / stats.total) * 100 : 0;
            const CategoryIcon = getCategoryIcon(category.value);

            return (
              <div className="rep-category-item" key={category.value}>
                <div className="rep-category-info">
                  <span className="rep-category-name">
                    <CategoryIcon size={14} aria-hidden="true" />
                    {category.label}
                  </span>
                  <strong>{count}</strong>
                </div>
                <div className="rep-category-track">
                  <div
                    className="rep-category-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mm-card rep-list-panel">
        <div className="mm-section-heading">
          <div>
            <h2>All Medical Reports</h2>
            <p>Search, preview and manage your uploaded records.</p>
          </div>
          {reports.length > 0 && (
            <span className="mm-badge mm-badge-slate">
              {filteredReports.length} of {reports.length} shown
            </span>
          )}
        </div>

        <div className="rep-toolbar">
          <div className="rep-search">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by title, file name, or description..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search reports"
            />
          </div>

          <div className="rep-filter">
            <Filter size={15} aria-hidden="true" />
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              aria-label="Filter by report category"
            >
              <option value="all">All Categories</option>
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="mm-btn mm-btn-secondary"
            onClick={() => loadReports()}
            disabled={loading}
          >
            {loading ? (
              <Loader2 size={15} className="mm-spin" aria-hidden="true" />
            ) : (
              <RefreshCw size={15} aria-hidden="true" />
            )}
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="mm-loading-state">
            <Loader2 size={24} className="mm-spin" aria-hidden="true" />
            <p>Loading your medical reports...</p>
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="mm-empty">
            <span className="mm-empty-icon" aria-hidden="true">
              <FolderOpen size={26} />
            </span>
            <h3>
              {reports.length === 0
                ? "No medical reports yet"
                : "No reports match your filters"}
            </h3>
            <p>
              {reports.length === 0
                ? "Upload your first medical report to securely store and access it anytime."
                : "Try a different search term or category filter to find your report."}
            </p>
<<<<<<< HEAD
            {reports.length > 0 &&
=======
            {reports.length === 0 ? (
              <button
                type="button"
                className="mm-btn mm-btn-primary"
                onClick={openUploadPanel}
              >
                <Plus size={16} aria-hidden="true" />
                Upload Your First Report
              </button>
            ) : (
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
              hasActiveFilters && (
                <button
                  type="button"
                  className="mm-btn mm-btn-secondary"
                  onClick={() => {
                    setSearch("");
                    setFilter("all");
                  }}
                >
                  Clear Filters
                </button>
<<<<<<< HEAD
              )}
=======
              )
            )}
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
          </div>
        ) : (
          <div className="rep-table-wrap">
            <table className="rep-table">
              <thead>
                <tr>
                  <th scope="col">Report</th>
                  <th scope="col">Report Type</th>
                  <th scope="col">Report Date</th>
                  <th scope="col">File</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredReports.map((report) => {
                  const isEditing = editingId === report._id;
                  const isDeleting = deletingId === report._id;
                  const isViewing = busyKey === `${report._id}:view`;
                  const isDownloading = busyKey === `${report._id}:download`;
                  const fileSize = formatFileSize(report.fileSize);

                  return (
                    <React.Fragment key={report._id}>
                      <tr className={isEditing ? "rep-row-editing" : ""}>
                        <td data-label="Report">
                          <div className="rep-name-cell">
                            <span
                              className="rep-file-icon"
                              aria-hidden="true"
                            >
                              <FileKindIcon report={report} />
                            </span>
                            <div className="rep-name-text">
                              <strong>{report.title}</strong>
                              <small>
                                {report.description || "No description"}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td data-label="Report Type">
                          <span className="mm-badge mm-badge-blue">
                            {getCategoryLabel(report.reportType)}
                          </span>
                        </td>

                        <td data-label="Report Date">
                          <span className="rep-date-cell">
                            <Calendar size={14} aria-hidden="true" />
                            {formatDate(report.reportDate)}
                          </span>
                        </td>

                        <td data-label="File">
                          <div className="rep-file-cell">
                            <span className="rep-file-name">
                              {report.fileName || "Report file"}
                            </span>
                            <span className="rep-file-meta">
                              {getFileKind(report)}
                              {fileSize ? ` · ${fileSize}` : ""}
                            </span>
                            <span className="rep-upload-date">
                              Uploaded {formatDate(report.createdAt, true)}
                            </span>
                          </div>
                        </td>

                        <td data-label="Actions">
                          <div className="rep-actions">
                            <button
                              type="button"
                              className="mm-btn mm-btn-secondary mm-btn-sm"
                              title="View report"
                              onClick={() => openReport(report)}
                              disabled={Boolean(busyKey)}
                            >
                              {isViewing ? (
                                <Loader2
                                  size={14}
                                  className="mm-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Eye size={14} aria-hidden="true" />
                              )}
                              View
                            </button>
                            <button
                              type="button"
                              className="mm-btn mm-btn-secondary mm-btn-sm"
                              title="Download report"
                              onClick={() => openReport(report, true)}
                              disabled={Boolean(busyKey)}
                            >
                              {isDownloading ? (
                                <Loader2
                                  size={14}
                                  className="mm-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Download size={14} aria-hidden="true" />
                              )}
                              Download
                            </button>
                            <button
                              type="button"
                              className="mm-btn mm-btn-ghost mm-btn-sm"
                              title="Edit report details"
                              onClick={() => startEdit(report)}
                              disabled={isEditing || isDeleting}
                            >
                              <Pencil size={14} aria-hidden="true" />
                              Edit
                            </button>
                            <button
                              type="button"
                              className="mm-btn mm-btn-danger mm-btn-sm"
                              title="Delete report"
                              onClick={() => deleteReport(report)}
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
                              {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isEditing && (
                        <tr className="rep-edit-row">
                          <td colSpan={5}>
                            <div className="rep-edit-panel">
                              <div className="rep-edit-head">
                                <h3>Edit Report Details</h3>
                                <p>
                                  Update the information saved for{" "}
                                  {report.fileName || report.title}.
                                </p>
                              </div>

                              <div className="rep-form-grid">
                                <label className="rep-field rep-field-wide">
                                  <span className="mm-label">
                                    Report Title{" "}
                                    <span className="rep-required">*</span>
                                  </span>
                                  <input
                                    type="text"
                                    maxLength={120}
                                    value={editForm.title || ""}
                                    onChange={(event) =>
                                      setEditForm({
                                        ...editForm,
                                        title: event.target.value
                                      })
                                    }
                                  />
                                </label>

                                <label className="rep-field">
                                  <span className="mm-label">Report Type</span>
                                  <select
                                    value={editForm.reportType || "other"}
                                    onChange={(event) =>
                                      setEditForm({
                                        ...editForm,
                                        reportType: event.target.value
                                      })
                                    }
                                  >
                                    {categories.map((item) => (
                                      <option
                                        key={item.value}
                                        value={item.value}
                                      >
                                        {item.label}
                                      </option>
                                    ))}
                                  </select>
                                </label>

                                <div className="rep-field">
                                  <label
                                    className="mm-label"
                                    htmlFor="rep-edit-report-date"
                                  >
                                    Report Date
                                  </label>
                                  <DatePicker
                                    id="rep-edit-report-date"
                                    value={editForm.reportDate || ""}
                                    onChange={(value) =>
                                      setEditForm({
                                        ...editForm,
                                        reportDate: value
                                      })
                                    }
                                    max={today}
                                    placeholder="DD/MM/YYYY"
                                    ariaLabel="Report date"
                                  />
                                </div>

                                <label className="rep-field rep-field-full">
                                  <span className="mm-label">Description</span>
                                  <textarea
                                    rows={2}
                                    maxLength={1000}
                                    value={editForm.description || ""}
                                    onChange={(event) =>
                                      setEditForm({
                                        ...editForm,
                                        description: event.target.value
                                      })
                                    }
                                  />
                                </label>
                              </div>

                              <div className="rep-form-actions">
                                <button
                                  type="button"
                                  className="mm-btn mm-btn-secondary"
                                  onClick={cancelEdit}
                                  disabled={savingEdit}
                                >
                                  Cancel
                                </button>
                                <button
                                  type="button"
                                  className="mm-btn mm-btn-primary"
                                  onClick={() => saveEdit(report._id)}
                                  disabled={savingEdit}
                                >
                                  {savingEdit && (
                                    <Loader2
                                      size={15}
                                      className="mm-spin"
                                      aria-hidden="true"
                                    />
                                  )}
                                  {savingEdit ? "Saving..." : "Save Changes"}
                                </button>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Reports;
