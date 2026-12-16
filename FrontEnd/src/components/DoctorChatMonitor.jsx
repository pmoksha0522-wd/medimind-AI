import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  AlertCircle,
  FileText,
  CheckCircle,
  MessageSquare,
  Eye,
  Send
} from "lucide-react";
import "../styles/Chatbot.css";

export default function DoctorChatMonitor() {
  const [conversations, setConversations] = useState([]);
  const [flaggedMessages, setFlaggedMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedConv, setSelectedConv] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [reviewingMessageId, setReviewingMessageId] = useState(null);

  useEffect(() => {
    loadDoctorConversations();
    const interval = setInterval(loadDoctorConversations, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadDoctorConversations = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        "http://localhost:5000/api/chatbot/doctor/conversations",
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setConversations(response.data.conversations || []);
      setFlaggedMessages(response.data.flaggedMessages || []);
      setError(null);
    } catch (err) {
      console.error("Error loading conversations:", err);
      setError("Failed to load conversations");
    } finally {
      setLoading(false);
    }
  };

  const handleReviewMessage = async (messageId) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(
        `http://localhost:5000/api/chatbot/messages/${messageId}/review`,
        { notes: reviewNote },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setReviewNote("");
      setReviewingMessageId(null);
      loadDoctorConversations();
    } catch (err) {
      console.error("Error reviewing message:", err);
      setError("Failed to submit review");
    }
  };

  if (loading) {
    return <div className="doctor-monitor-loading">Loading conversations...</div>;
  }

  return (
    <div className="doctor-chat-monitor">
      <div className="monitor-header">
        <h2>Patient Chat Monitor</h2>
        <div className="monitor-stats">
          <div className="stat">
            <span className="stat-label">Total Conversations</span>
            <span className="stat-value">{conversations.length}</span>
          </div>
          <div className="stat">
            <span className="stat-label">Flagged for Review</span>
            <span className="stat-value alert">{flaggedMessages.length}</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="monitor-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <div className="monitor-content">
        {/* Flagged Messages Section */}
        <div className="flagged-section">
          <h3>
            <AlertCircle size={20} />
            Flagged for Immediate Review
          </h3>

          {flaggedMessages.length === 0 ? (
            <div className="no-flagged">
              <CheckCircle size={32} />
              <p>No flagged messages - all conversations are healthy!</p>
            </div>
          ) : (
            <div className="flagged-list">
              {flaggedMessages.map(msg => (
                <div key={msg._id} className="flagged-message-item">
                  <div className="flagged-header">
                    <div>
                      <strong className="patient-name">
                        {msg.conversationId?.conversationId}
                      </strong>
                      <span className="sender-role">{msg.senderRole}</span>
                    </div>
                    <span className="flag-time">
                      {new Date(msg.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flagged-content">{msg.content}</div>

                  {reviewingMessageId === msg._id ? (
                    <div className="review-form">
                      <textarea
                        value={reviewNote}
                        onChange={(e) => setReviewNote(e.target.value)}
                        placeholder="Add clinical notes or recommendations..."
                        rows="4"
                      />
                      <div className="review-actions">
                        <button
                          onClick={() => handleReviewMessage(msg._id)}
                          className="submit-review-btn"
                        >
                          <Send size={16} /> Submit Review
                        </button>
                        <button
                          onClick={() => {
                            setReviewingMessageId(null);
                            setReviewNote("");
                          }}
                          className="cancel-review-btn"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => setReviewingMessageId(msg._id)}
                      className="review-btn"
                    >
                      <Eye size={16} /> Add Review Note
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Conversations List */}
        <div className="conversations-section">
          <h3>
            <MessageSquare size={20} />
            Patient Conversations
          </h3>

          {conversations.length === 0 ? (
            <div className="no-conversations">
              <FileText size={32} />
              <p>No conversations to review</p>
            </div>
          ) : (
            <div className="doctor-conversations-list">
              {conversations.map(conv => (
                <div
                  key={conv._id}
                  className={`conversation-review-item ${selectedConv === conv._id ? "selected" : ""
                    }`}
                  onClick={() => setSelectedConv(conv._id)}
                >
                  <div className="conv-info">
                    <div className="conv-patient">
                      <strong>{conv.patientId?.name}</strong>
                      <span className="patient-email">{conv.patientId?.email}</span>
                    </div>
                    {conv.emergencyFlagRaised && (
                      <span className="emergency-badge">
                        <AlertCircle size={14} />
                        Emergency
                      </span>
                    )}
                  </div>

                  <div className="conv-stats">
                    <span className="msg-count">
                      {conv.messages?.length || 0} messages
                    </span>
                    <span className="conv-date">
                      {new Date(conv.lastMessageTimestamp).toLocaleDateString()}
                    </span>
                  </div>

                  {conv.summary && (
                    <div className="conv-summary">
                      <strong>Summary:</strong>
                      <p>{conv.summary.substring(0, 100)}...</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
