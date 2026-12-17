import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Navigate } from "react-router-dom";
import axios from "axios";
import ChatInterface from "../components/ChatInterface";
import ChatHistory from "../components/ChatHistory";
import ChatbotSafety from "../components/ChatbotSafety";
import DoctorChatMonitor from "../components/DoctorChatMonitor";
import AdminChatAnalytics from "../components/AdminChatAnalytics";
import { Plus, AlertCircle } from "lucide-react";
import "../styles/Chatbot.css";

export default function Chatbot() {
  const { user } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [view, setView] = useState("chat"); // chat, safety, monitor, analytics
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

<<<<<<< HEAD
  if (!user || typeof user !== "object" || !user.role) {
=======
  if (!user) {
>>>>>>> e6ed9c7446f105a52a8b28c3a0213da16979ccf7
    return <Navigate to="/login" replace />;
  }

  // Role-based view selection
  const canViewChat = ["patient", "doctor"].includes(user.role);
  const canViewMonitor = ["doctor", "admin"].includes(user.role);
  const canViewAnalytics = user.role === "admin";

  const handleNewConversation = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("token");
      const payload =
        user.role === "patient" ? {} : { patientId: user._id };

      const response = await axios.post(
        "http://localhost:5000/api/chatbot/conversations",
        payload,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setSelectedConversation(response.data.conversation._id);
      setView("chat");
    } catch (err) {
      console.error("Error creating conversation:", err);
      setError(
        err.response?.data?.message || "Failed to create conversation"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chatbot-page">
      {/* Header */}
      <div className="chatbot-header">
        <div className="header-content">
          <h1>MediMind AI Health Assistant</h1>
          <p className="header-subtitle">
            Your intelligent healthcare companion
          </p>
        </div>

        {error && (
          <div className="page-error">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button onClick={() => setError(null)}>Dismiss</button>
          </div>
        )}
      </div>

      <div className="chatbot-container">
        {/* Sidebar - Navigation & History */}
        <aside className="chatbot-sidebar">
          <div className="sidebar-section">
            <h3 className="sidebar-title">Navigation</h3>
            <nav className="chatbot-nav">
              {canViewChat && (
                <>
                  <button
                    className={`nav-btn ${view === "chat" ? "active" : ""}`}
                    onClick={() => setView("chat")}
                  >
                    💬 Chat
                  </button>
                  <button
                    className={`nav-btn ${view === "safety" ? "active" : ""}`}
                    onClick={() => setView("safety")}
                  >
                    ⚠️ Safety Information
                  </button>
                </>
              )}

              {canViewMonitor && (
                <button
                  className={`nav-btn ${view === "monitor" ? "active" : ""}`}
                  onClick={() => setView("monitor")}
                >
                  👨‍⚕️ Patient Monitor
                </button>
              )}

              {canViewAnalytics && (
                <button
                  className={`nav-btn ${view === "analytics" ? "active" : ""}`}
                  onClick={() => setView("analytics")}
                >
                  📊 Analytics
                </button>
              )}
            </nav>
          </div>

          {/* Chat History - Only for patient/doctor in chat view */}
          {canViewChat && view === "chat" && (
            <>
              <div className="sidebar-divider" />
              <ChatHistory
                selectedConversation={selectedConversation}
                onSelectConversation={setSelectedConversation}
                onNewConversation={handleNewConversation}
                onConversationDeleted={() => setSelectedConversation(null)}
              />
            </>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="chatbot-main">
          {view === "chat" && canViewChat && (
            <div className="chat-view">
              {!selectedConversation ? (
                <div className="no-conversation-selected">
                  <div className="empty-state">
                    <div className="empty-icon">💬</div>
                    <h2>No conversation selected</h2>
                    <p>
                      Start a new chat or select an existing conversation from
                      the sidebar
                    </p>
                    <button
                      onClick={handleNewConversation}
                      disabled={loading}
                      className="new-conv-btn"
                    >
                      <Plus size={20} />
                      Start New Conversation
                    </button>
                  </div>
                </div>
              ) : (
                <ChatInterface conversationId={selectedConversation} />
              )}
            </div>
          )}

          {view === "safety" && canViewChat && (
            <div className="safety-view">
              <ChatbotSafety />
            </div>
          )}

          {view === "monitor" && canViewMonitor && (
            <div className="monitor-view">
              <DoctorChatMonitor />
            </div>
          )}

          {view === "analytics" && canViewAnalytics && (
            <div className="analytics-view">
              <AdminChatAnalytics />
            </div>
          )}

          {!canViewChat && !canViewMonitor && !canViewAnalytics && (
            <div className="access-denied">
              <AlertCircle size={48} />
              <h2>Access Denied</h2>
              <p>Your role does not have access to the chatbot service</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
