
import React, { useEffect, useMemo, useRef, useState } from "react";
import "./Reports.css";

const API_URL = "http://localhost:5000/api/reports";

const categories = [
  { value: "blood-test", label: "Blood Test" },
  { value: "x-ray", label: "X-Ray" },
  { value: "mri", label: "MRI Scan" },
  { value: "ct-scan", label: "CT Scan" },
  { value: "prescription", label: "Prescription" },
  { value: "other", label: "Other" }
];

const emptyForm = {
  title: "",
  reportType: "blood-test",
  description: "",
  reportDate: new Date().toISOString().slice(0, 10)
};

function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [showUpload, setShowUpload] = useState(false);

  const fileInputRef = useRef(null);

  const token = localStorage.getItem("token");

  const authHeaders = {
    Authorization: `Bearer ${token}`
  };

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        headers: authHeaders
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load reports.");
      }

      setReports(data.reports || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        result[report.reportType]++;
      }
    });

    return result;
  }, [reports]);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const matchesSearch =
        report.title?.toLowerCase().includes(search.toLowerCase()) ||
        report.description?.toLowerCase().includes(search.toLowerCase()) ||
        report.fileName?.toLowerCase().includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" || report.reportType === filter;

      return matchesSearch && matchesFilter;
    });
  }, [reports, search, filter]);

  const getCategoryName = (value) => {
    return categories.find((item) => item.value === value)?.label || "Other";
  };

  const getFile = (file) => {
    if (!file) {
      setError("Please select a file.");
      return;
    }

    const allowed = ["application/pdf", "image/jpeg", "image/png"];

    if (!allowed.includes(file.type)) {
      setError("Only PDF, JPG and PNG files are allowed.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File size must be less than 10 MB.");
      return;
    }

    setError("");
    setSelectedFile(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();

    if (!selectedFile) {
      setError("Please select a medical report file.");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setMessage("");

      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("title", form.title);
      formData.append("reportType", form.reportType);
      formData.append("description", form.description);
      formData.append("reportDate", form.reportDate);

      const response = await fetch(API_URL, {
        method: "POST",
        headers: authHeaders,
        body: formData
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Report upload failed.");
      }

      setMessage("Medical report uploaded successfully!");
      setForm(emptyForm);
      setSelectedFile(null);
      setShowUpload(false);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await loadReports();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const openReport = async (report, download = false) => {
    try {
      setError("");

      const response = await fetch(
        `${API_URL}/${report._id}/file`,
        { headers: authHeaders }
      );

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Unable to open report.");
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      if (download) {
        const link = document.createElement("a");
        link.href = objectUrl;
        link.download = report.fileName || report.title;
        document.body.appendChild(link);
        link.click();
        link.remove();
      } else {
        window.open(objectUrl, "_blank", "noopener,noreferrer");
      }

      setTimeout(() => URL.revokeObjectURL(objectUrl), 60000);
    } catch (err) {
      setError(err.message);
    }
  };

  const startEdit = (report) => {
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

  const saveEdit = async (id) => {
    try {
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/${id}`, {
        method: "PUT",
        headers: {
          ...authHeaders,
          "Content-Type": "application/json"
        },
        body: JSON.stringify(editForm)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update report.");
      }

      setEditingId(null);
      setMessage("Report details updated successfully.");
      await loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteReport = async (report) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${report.title}"? This will also delete its uploaded file.`
    );

    if (!confirmed) return;

    try {
      setError("");
      setMessage("");

      const response = await fetch(`${API_URL}/${report._id}`, {
        method: "DELETE",
        headers: authHeaders
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to delete report.");
      }

      setMessage("Report deleted successfully.");
      await loadReports();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="reports-page">
      <div className="reports-header">
        <div>
          <span className="reports-eyebrow">HEALTH RECORDS</span>
          <h1>Medical Reports</h1>
          <p>Upload, organize and securely manage your medical records.</p>
        </div>

        <button
          className="report-primary-btn"
          onClick={() => {
            setShowUpload(!showUpload);
            setMessage("");
            setError("");
          }}
        >
          <span>＋</span> Upload Report
        </button>
      </div>

      {message && <div className="report-success">{message}</div>}
      {error && <div className="report-error">{error}</div>}

      <section className="report-stats">
        <div className="report-stat-card total-card">
          <div className="stat-icon">📁</div>
          <span>Total Reports</span>
          <strong>{stats.total}</strong>
          <small>Your uploaded medical records</small>
        </div>

        <div className="report-stat-card">
          <div className="stat-icon">🩸</div>
          <span>Blood Tests</span>
          <strong>{stats["blood-test"]}</strong>
          <small>Blood test reports</small>
        </div>

        <div className="report-stat-card">
          <div className="stat-icon">🩻</div>
          <span>Imaging Reports</span>
          <strong>{stats["x-ray"] + stats.mri + stats["ct-scan"]}</strong>
          <small>X-Ray, MRI and CT scans</small>
        </div>

        <div className="report-stat-card">
          <div className="stat-icon">💊</div>
          <span>Prescriptions</span>
          <strong>{stats.prescription}</strong>
          <small>Prescription records</small>
        </div>
      </section>

      <section className="report-analytics">
        <div className="report-section-heading">
          <div>
            <h2>Report Categories</h2>
            <p>Overview of your medical records</p>
          </div>
          <span className="report-total-label">{stats.total} records</span>
        </div>

        <div className="category-bars">
          {categories.map((category) => {
            const count = stats[category.value];
            const percentage = stats.total
              ? (count / stats.total) * 100
              : 0;

            return (
              <div className="category-bar-item" key={category.value}>
                <div className="category-bar-info">
                  <span>{category.label}</span>
                  <strong>{count}</strong>
                </div>
                <div className="category-bar-track">
                  <div
                    className="category-bar-fill"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {showUpload && (
        <section className="report-upload-panel">
          <div className="report-section-heading">
            <div>
              <h2>Upload Medical Report</h2>
              <p>Add a new document to your health records.</p>
            </div>
            <button
              className="report-close-btn"
              onClick={() => setShowUpload(false)}
            >
              ✕
            </button>
          </div>

          <form onSubmit={handleUpload}>
            <div
              className={`report-dropzone ${dragging ? "drag-active" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                getFile(e.dataTransfer.files[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  fileInputRef.current?.click();
                }
              }}
            >
              <div className="drop-icon">☁</div>
              <h3>Drag & Drop your report here</h3>
              <p>or click to browse files</p>
              <span>PDF, JPG or PNG · Maximum 10 MB</span>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                hidden
                onChange={(e) => getFile(e.target.files[0])}
              />
            </div>

            {selectedFile && (
              <div className="selected-file">
                <span>📄</span>
                <div>
                  <strong>{selectedFile.name}</strong>
                  <small>
                    {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
                  </small>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                >
                  Remove
                </button>
              </div>
            )}

            <div className="report-form-grid">
              <label>
                Report Title *
                <input
                  type="text"
                  required
                  maxLength={120}
                  placeholder="e.g. Complete Blood Count"
                  value={form.title}
                  onChange={(e) =>
                    setForm({ ...form, title: e.target.value })
                  }
                />
              </label>

              <label>
                Report Type *
                <select
                  value={form.reportType}
                  onChange={(e) =>
                    setForm({ ...form, reportType: e.target.value })
                  }
                >
                  {categories.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Report Date *
                <input
                  type="date"
                  required
                  value={form.reportDate}
                  onChange={(e) =>
                    setForm({ ...form, reportDate: e.target.value })
                  }
                />
              </label>

              <label className="full-width">
                Description
                <textarea
                  rows="3"
                  maxLength={1000}
                  placeholder="Enter report details..."
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="report-form-actions">
              <button
                type="button"
                className="report-cancel-btn"
                onClick={() => setShowUpload(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="report-primary-btn"
                disabled={uploading}
              >
                {uploading ? "Uploading..." : "Upload Report"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="report-list-section">
        <div className="report-section-heading">
          <div>
            <h2>All Medical Reports</h2>
            <p>Search and manage your uploaded records.</p>
          </div>
        </div>

        <div className="report-toolbar">
          <input
            type="search"
            placeholder="Search reports..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <button className="report-refresh-btn" onClick={loadReports}>
            ↻ Refresh
          </button>
        </div>

        {loading ? (
          <div className="report-empty">Loading your medical reports...</div>
        ) : filteredReports.length === 0 ? (
          <div className="report-empty">
            <div>📂</div>
            <h3>No medical reports found</h3>
            <p>Upload your first medical report to get started.</p>
            <button
              className="report-primary-btn"
              onClick={() => setShowUpload(true)}
            >
              Upload Your First Report
            </button>
          </div>
        ) : (
          <div className="report-table-wrap">
            <table className="report-table">
              <thead>
                <tr>
                  <th>Report</th>
                  <th>Category</th>
                  <th>Report Date</th>
                  <th>File</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredReports.map((report) => (
                  <React.Fragment key={report._id}>
                    <tr>
                      <td>
                        <div className="report-name-cell">
                          <span className="report-file-icon">📄</span>
                          <div>
                            <strong>{report.title}</strong>
                            <small>{report.description || "No description"}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="report-category-tag">
                          {getCategoryName(report.reportType)}
                        </span>
                      </td>

                      <td>
                        {report.reportDate
                          ? new Date(report.reportDate).toLocaleDateString()
                          : "—"}
                      </td>

                      <td>
                        <span className="report-file-name">
                          {report.fileName || "Report file"}
                        </span>
                      </td>

                      <td>
                        <div className="report-actions">
                          <button
                            title="Preview"
                            onClick={() => openReport(report)}
                          >
                            View
                          </button>
                          <button
                            title="Download"
                            onClick={() => openReport(report, true)}
                          >
                            Download
                          </button>
                          <button
                            title="Edit"
                            onClick={() => startEdit(report)}
                          >
                            Edit
                          </button>
                          <button
                            className="delete-action"
                            title="Delete"
                            onClick={() => deleteReport(report)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>

                    {editingId === report._id && (
                      <tr>
                        <td colSpan="5">
                          <div className="report-edit-panel">
                            <h3>Edit Report Details</h3>
                            <div className="report-form-grid">
                              <label>
                                Title
                                <input
                                  value={editForm.title}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      title: e.target.value
                                    })
                                  }
                                />
                              </label>

                              <label>
                                Category
                                <select
                                  value={editForm.reportType}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      reportType: e.target.value
                                    })
                                  }
                                >
                                  {categories.map((item) => (
                                    <option key={item.value} value={item.value}>
                                      {item.label}
                                    </option>
                                  ))}
                                </select>
                              </label>

                              <label>
                                Report Date
                                <input
                                  type="date"
                                  value={editForm.reportDate}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      reportDate: e.target.value
                                    })
                                  }
                                />
                              </label>

                              <label className="full-width">
                                Description
                                <textarea
                                  rows="2"
                                  value={editForm.description}
                                  onChange={(e) =>
                                    setEditForm({
                                      ...editForm,
                                      description: e.target.value
                                    })
                                  }
                                />
                              </label>
                            </div>

                            <div className="report-form-actions">
                              <button
                                className="report-cancel-btn"
                                onClick={() => setEditingId(null)}
                              >
                                Cancel
                              </button>
                              <button
                                className="report-primary-btn"
                                onClick={() => saveEdit(report._id)}
                              >
                                Save Changes
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default Reports;
