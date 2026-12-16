import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Send,
  Plus,
  AlertCircle,
  Loader,
  Heart,
  Zap
} from "lucide-react";
import "../styles/HealthAssistant.css";

const SUGGESTED_QUESTIONS = [
  "What are common symptoms of diabetes?",
  "How can I maintain a healthy lifestyle?",
  "What is the importance of regular health checkups?",
  "When should I consult a doctor?"
];

const MEDICAL_DISCLAIMER = `This AI Health Assistant provides educational health information only. It is NOT a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare provider for medical concerns. In case of emergency, please call emergency services (911/999/000).`;

export default function HealthAssistant() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [error, setError] = useState(null);
  const [showWelcome, setShowWelcome] = useState(true);
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const messagesEndRef = useRef(null);

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!user) {
      navigate("/login", { replace: true });
    }
  }, [user, navigate]);

  // Initialize conversation
  useEffect(() => {
    if (!conversationId) {
      const initializeConversation = async () => {
        try {
          const token = localStorage.getItem("token");
          const response = await axios.post(
            "http://localhost:5000/api/chatbot/conversations",
            {},
            {
              headers: { Authorization: `Bearer ${token}` }
            }
          );
          setConversationId(response.data.conversation._id);
        } catch (err) {
          console.error("Error initializing conversation:", err);
          setError("Failed to initialize chat. Please refresh and try again.");
        }
      };

      initializeConversation();
    }
  }, [conversationId]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSendMessage = async (text) => {
    if (!text.trim() || !conversationId || !disclaimerAccepted) return;

    setShowWelcome(false);
    setError(null);
    const userMessage = { role: "user", content: text, timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setInputValue("");
    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `http://localhost:5000/api/chatbot/conversations/${conversationId}/messages`,
        { content: text },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      const aiMessage = {
        role: "assistant",
        content: response.data.message.content,
        timestamp: new Date(),
        emergencyFlag: response.data.message.emergencyKeywordsDetected
      };

      setMessages((prev) => [...prev, aiMessage]);

      // Show emergency banner if detected
      if (response.data.message.emergencyKeywordsDetected) {
        setError(
          "🚨 EMERGENCY DETECTED: If this is a life-threatening emergency, please call emergency services immediately (911/999/000)."
        );
      }

      scrollToBottom();
    } catch (err) {
      console.error("Error sending message:", err);
      setError("Failed to send message. Please try again.");
      setMessages((prev) => prev.slice(0, -1)); // Remove user message on error
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestedQuestion = (question) => {
    handleSendMessage(question);
  };

  const handleNewChat = () => {
    setMessages([]);
    setShowWelcome(true);
    setDisclaimerAccepted(false);
    setError(null);
    
    // Create new conversation
    const initializeConversation = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.post(
          "http://localhost:5000/api/chatbot/conversations",
          {},
          {
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        setConversationId(response.data.conversation._id);
      } catch (err) {
        console.error("Error initializing conversation:", err);
        setError("Failed to start new chat. Please try again.");
      }
    };
    
    initializeConversation();
  };

  if (!user) {
    return null;
  }

  return (
    <div className="health-assistant-container">
      {/* Header */}
      <div className="ha-header">
        <div className="ha-header-content">
          <div className="ha-logo-section">
            <div className="ha-logo">
              <Heart size={22} />
            </div>
            <div>
              <h1>Health Assistant</h1>
              <p>AI-Powered Healthcare Information</p>
            </div>
          </div>
          <button
            className="ha-new-chat-btn"
            onClick={handleNewChat}
            title="Start a new conversation"
          >
            <Plus size={16} /> New Chat
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="ha-main">
        {/* Chat Messages */}
        <div className="ha-messages-area">
          {showWelcome && messages.length === 0 ? (
            <div className="ha-welcome">
              <div className="ha-welcome-icon">
                <Heart size={40} />
              </div>
              <h2>Welcome to Health Assistant</h2>
              <p className="ha-welcome-subtitle">
                Get instant answers to your health questions with AI-powered guidance.
              </p>

              {/* Medical Disclaimer */}
              <div className="ha-disclaimer">
                <AlertCircle size={16} />
                <div>
                  <strong>Important Disclaimer</strong>
                  <p>{MEDICAL_DISCLAIMER}</p>
                </div>
              </div>

              {/* Disclaimer Acceptance */}
              <div className="ha-disclaimer-action">
                <input
                  type="checkbox"
                  id="disclaimer-checkbox"
                  checked={disclaimerAccepted}
                  onChange={(e) => setDisclaimerAccepted(e.target.checked)}
                />
                <label htmlFor="disclaimer-checkbox">
                  I understand and accept the medical disclaimer
                </label>
              </div>

              {/* Suggested Questions */}
              {disclaimerAccepted && (
                <div className="ha-suggested">
                  <p className="ha-suggested-label">
                    <Zap size={14} /> Quick Questions
                  </p>
                  <div className="ha-suggested-grid">
                    {SUGGESTED_QUESTIONS.map((question, idx) => (
                      <button
                        key={idx}
                        className="ha-suggested-btn"
                        onClick={() => handleSuggestedQuestion(question)}
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="ha-messages">
              {messages.map((msg, idx) => (
                <div key={idx} className={`ha-message ha-message-${msg.role}`}>
                  <div className="ha-message-avatar">
                    {msg.role === "user" ? "👤" : "🤖"}
                  </div>
                  <div className="ha-message-content">
                    <div className="ha-message-bubble">
                      {msg.content}
                    </div>
                    {msg.emergencyFlag && (
                      <span className="ha-emergency-badge">
                        ⚠️ Emergency Keywords Detected
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="ha-message ha-message-assistant">
                  <div className="ha-message-avatar">🤖</div>
                  <div className="ha-message-content">
                    <div className="ha-message-bubble ha-typing">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Error Banner */}
          {error && (
            <div className={`ha-error ${error.includes("EMERGENCY") ? "ha-emergency" : ""}`}>
              {error}
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="ha-input-area">
          {!disclaimerAccepted && messages.length === 0 && (
            <div className="ha-input-notice">
              Accept the disclaimer above to start chatting
            </div>
          )}
          <div className="ha-input-wrapper">
            <input
              type="text"
              className="ha-input"
              placeholder="Ask about symptoms, health tips, or wellness..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === "Enter" && !loading && disclaimerAccepted) {
                  handleSendMessage(inputValue);
                }
              }}
              disabled={loading || !disclaimerAccepted || !conversationId}
            />
            <button
              className="ha-send-btn"
              onClick={() => handleSendMessage(inputValue)}
              disabled={loading || !disclaimerAccepted || !inputValue.trim() || !conversationId}
              title="Send message"
            >
              {loading ? <Loader size={16} className="spinner" /> : <Send size={16} />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
