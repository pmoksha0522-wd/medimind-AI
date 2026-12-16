import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { AlertCircle, TrendingUp, Users, MessageSquare, Eye } from "lucide-react";
import "../styles/Chatbot.css";

export default function AdminChatAnalytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadAnalytics();
    const interval = setInterval(loadAnalytics, 60000);
    return () => clearInterval(interval);
  }, []);

  const loadAnalytics = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        "http://localhost:5000/api/chatbot/admin/analytics",
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setAnalytics(response.data.analytics);
      setError(null);
    } catch (err) {
      console.error("Error loading analytics:", err);
      setError("Failed to load analytics");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="analytics-loading">Loading analytics...</div>;
  }

  if (!analytics) {
    return (
      <div className="analytics-error">
        <AlertCircle size={32} />
        <p>Unable to load analytics data</p>
      </div>
    );
  }

  const COLORS = ["#0066cc", "#00cc99", "#ffcc00", "#ff6666", "#cc99ff"];

  return (
    <div className="admin-chat-analytics">
      <div className="analytics-header">
        <h2>Chatbot Analytics Dashboard</h2>
        <div className="analytics-timestamp">
          Last updated: {new Date(analytics.systemStatus.timestamp).toLocaleString()}
        </div>
      </div>

      {error && (
        <div className="analytics-error-banner">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Key Metrics */}
      <div className="analytics-metrics">
        <div className="metric-card">
          <div className="metric-icon conversations">
            <MessageSquare size={32} />
          </div>
          <div className="metric-data">
            <span className="metric-label">Total Conversations</span>
            <span className="metric-value">{analytics.conversations.total}</span>
            <span className="metric-subtext">
              {analytics.conversations.active} active
            </span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon emergency">
            <AlertCircle size={32} />
          </div>
          <div className="metric-data">
            <span className="metric-label">Emergency Flagged</span>
            <span className="metric-value">
              {analytics.conversations.emergencyFlagged}
            </span>
            <span className="metric-subtext">
              {((analytics.conversations.emergencyFlagged /
                (analytics.conversations.total || 1)) *
                100).toFixed(1)}
              % of total
            </span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon messages">
            <Eye size={32} />
          </div>
          <div className="metric-data">
            <span className="metric-label">Messages Generated</span>
            <span className="metric-value">{analytics.messages.total}</span>
            <span className="metric-subtext">
              {analytics.messages.aiGenerated} from AI
            </span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon review">
            <TrendingUp size={32} />
          </div>
          <div className="metric-data">
            <span className="metric-label">Messages Reviewed</span>
            <span className="metric-value">{analytics.messages.reviewed}</span>
            <span className="metric-subtext">
              {analytics.messages.flaggedForReview} pending review
            </span>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="analytics-charts">
        {/* Conversation Status Distribution */}
        {analytics.conversations.byStatus && analytics.conversations.byStatus.length > 0 && (
          <div className="chart-container">
            <h3>Conversation Status Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics.conversations.byStatus}
                  dataKey="count"
                  nameKey="_id"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {analytics.conversations.byStatus.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Top Symptoms */}
        {analytics.symptoms && analytics.symptoms.length > 0 && (
          <div className="chart-container">
            <h3>Top Detected Symptoms</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.symptoms}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="_id" angle={-45} textAnchor="end" height={80} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#0066cc" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* System Status */}
      <div className="system-status">
        <h3>System Status</h3>
        <div className="status-items">
          <div className="status-item">
            <span className="status-label">Chatbot Service:</span>
            <span className={`status-badge ${analytics.systemStatus.chatbotEnabled ? "enabled" : "disabled"}`}>
              {analytics.systemStatus.chatbotEnabled ? "Enabled" : "Disabled"}
            </span>
          </div>

          <div className="status-item">
            <span className="status-label">Average Conversation Length:</span>
            <span className="status-value">
              {analytics.conversations.avgLength.toFixed(1)} messages
            </span>
          </div>

          <div className="status-item">
            <span className="status-label">Max Conversation Length:</span>
            <span className="status-value">
              {analytics.conversations.maxMessageCount || "N/A"} messages
            </span>
          </div>
        </div>
      </div>

      {/* Detailed Statistics */}
      <div className="detailed-stats">
        <h3>Detailed Statistics</h3>
        <div className="stats-grid">
          <div className="stat-block">
            <span className="stat-title">Conversation Metrics</span>
            <ul>
              <li>
                <strong>Active:</strong> {analytics.conversations.active}
              </li>
              <li>
                <strong>Emergency Flagged:</strong>{" "}
                {analytics.conversations.emergencyFlagged}
              </li>
              <li>
                <strong>Average Length:</strong>{" "}
                {analytics.conversations.avgLength.toFixed(1)} messages
              </li>
            </ul>
          </div>

          <div className="stat-block">
            <span className="stat-title">Message Metrics</span>
            <ul>
              <li>
                <strong>Total Messages:</strong> {analytics.messages.total}
              </li>
              <li>
                <strong>AI Generated:</strong> {analytics.messages.aiGenerated}
              </li>
              <li>
                <strong>Flagged for Review:</strong>{" "}
                {analytics.messages.flaggedForReview}
              </li>
              <li>
                <strong>Reviewed:</strong> {analytics.messages.reviewed}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
