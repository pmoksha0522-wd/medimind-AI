import React, { useState, useEffect } from "react";
import axios from "axios";
import { Plus, MessageSquare, Trash2, Archive, AlertCircle } from "lucide-react";
import "../styles/Chatbot.css";

export default function ChatHistory({ selectedConversation, onSelectConversation, onNewConversation, onConversationDeleted }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState("all"); // all, active, emergency

  useEffect(() => {
    loadConversations();
    // Refresh every 30 seconds
    const interval = setInterval(loadConversations, 30000);
    return () => clearInterval(interval);
  }, []);

  const loadConversations = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(
        "http://localhost:5000/api/chatbot/conversations",
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setConversations(response.data.conversations || []);
      setError(null);
    } catch (err) {
      console.error("Error loading conversations:", err);
      setError("Failed to load conversations");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteConversation = async (conversationId) => {
    if (!window.confirm("Delete this conversation? This cannot be undone.")) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      await axios.delete(
        `http://localhost:5000/api/chatbot/conversations/${conversationId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setConversations(
        conversations.filter(c => c._id !== conversationId)
      );

      if (selectedConversation === conversationId) {
        onSelectConversation(null);
      }

      onConversationDeleted?.();
    } catch (err) {
      console.error("Error deleting conversation:", err);
      setError("Failed to delete conversation");
    }
  };

  const getFilteredConversations = () => {
    return conversations.filter(conv => {
      if (filter === "active") return conv.status === "active";
      if (filter === "emergency") return conv.emergencyFlagRaised;
      return true;
    });
  };

  const filteredConversations = getFilteredConversations();

  return (
    <div className="chat-history">
      <div className="chat-history-header">
        <h3>Conversations</h3>
        <button className="new-chat-btn" onClick={onNewConversation} title="Start new conversation">
          <Plus size={20} />
        </button>
      </div>

      {error && (
        <div className="chat-history-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      <div className="chat-history-filters">
        <button
          className={`filter-btn ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
        >
          All ({conversations.length})
        </button>
        <button
          className={`filter-btn ${filter === "active" ? "active" : ""}`}
          onClick={() => setFilter("active")}
        >
          Active
        </button>
        <button
          className={`filter-btn ${filter === "emergency" ? "active" : ""}`}
          onClick={() => setFilter("emergency")}
        >
          Emergency
        </button>
      </div>

      <div className="chat-history-list">
        {loading ? (
          <div className="chat-history-loading">Loading conversations...</div>
        ) : filteredConversations.length === 0 ? (
          <div className="chat-history-empty">
            <MessageSquare size={32} />
            <p>No conversations found</p>
            <button onClick={onNewConversation} className="new-chat-link">
              Start a new chat
            </button>
          </div>
        ) : (
          filteredConversations.map(conversation => (
            <div
              key={conversation._id}
              className={`conversation-item ${selectedConversation === conversation._id ? "selected" : ""
                }`}
              onClick={() => onSelectConversation(conversation._id)}
            >
              <div className="conversation-info">
                <div className="conversation-title">
                  {conversation.title}
                  {conversation.emergencyFlagRaised && (
                    <span className="emergency-badge">
                      <AlertCircle size={14} />
                      Emergency
                    </span>
                  )}
                </div>
                <div className="conversation-meta">
                  <span className={`status-badge ${conversation.status}`}>
                    {conversation.status}
                  </span>
                  <span className="conversation-date">
                    {new Date(conversation.lastMessageTimestamp).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="conversation-actions">
                <button
                  className="action-btn delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteConversation(conversation._id);
                  }}
                  title="Delete conversation"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
