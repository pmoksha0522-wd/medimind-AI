import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Send,
  Plus,
  Trash2,
  AlertCircle,
  Loader,
  ChevronRight,
  Heart,
  Zap
} from "lucide-react";
import "../styles/AIHealthAssistant.css";

const SUGGESTED_QUESTIONS = [
  "What are common symptoms of diabetes?",
  "How can I maintain a healthy lifestyle?",
  "What is the importance of regular health checkups?",
  "When should I consult a doctor?"
];

const MEDICAL_DISCLAIMER = `This AI Health Assistant provides educational health information only. It is NOT a substitute for professional medical advice, diagnosis, or treatment. Always consult with a qualified healthcare provider for medical concerns. In case of emergency, please call emergency services (911/999/000).`;

export default function AIHealthAssistant() {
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
  }, []);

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

  const handleContinueToDashboard = () => {
    navigate("/");
  };

  return (
    <div className="ai-health-assistant">
      {/* Header */}
      <div className="aha-header">
        <div className="aha-logo-section">
          <div className="aha-logo">
            <Heart size={24} />
          </div>
          <div>
            <h1>MediMind AI Assistant</h1>
            <p>Your Intelligent Healthcare Companion</p>
          </div>
        </div>
        <button
          className="aha-new-chat-btn"
          onClick={handleNewChat}
          title="Start a new conversation"
        >
          <Plus size={18} /> New Chat
        </button>
      </div>

      {/* Main Chat Area */}
      <div className="aha-container">
        {/* Chat Messages */}
        <div className="aha-messages-area">
          {showWelcome && messages.length === 0 ? (
            <div className="aha-welcome">
              <div className="aha-welcome-icon">
                <Heart size={48} />
              </div>
              <h2>Hello! Welcome to MediMind AI Assistant</h2>
              <p className="aha-welcome-subtitle">
                Your intelligent healthcare companion. Ask questions, explore general health information, and get guidance.
              </p>

              {/* Medical Disclaimer */}
              <div className="aha-disclaimer">
                <AlertCircle size={18} />
                <div>
                  <strong>Important Medical Disclaimer</strong>
                  <p>{MEDICAL_DISCLAIMER}</p>
                </div>
              </div>

              {/* Disclaimer Acceptance */}
              <div className="aha-disclaimer-action">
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
              <div className="aha-suggested">
                <p className="aha-suggested-label">
                  <Zap size={16} /> Suggested Questions
                </p>
                <div className="aha-suggested-grid">
                  {SUGGESTED_QUESTIONS.map((question, idx) => (
                    <button
                      key={idx}
                      className="aha-suggested-btn"
                      onClick={() => handleSuggestedQuestion(question)}
                      disabled={!disclaimerAccepted}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="aha-messages">
              {messages.map((msg, idx) => (
                <div key={idx} className={`aha-message aha-message-${msg.role}`}>
                  <div className="aha-message-avatar">
                    {msg.role === "user" ? (
                      <div className="aha-avatar-user">👤</div>
                    ) : (
                      <div className="aha-avatar-ai">🤖</div>
                    )}
                  </div>
                  <div className="aha-message-content">
                    <div className="aha-message-bubble">
                      {msg.content}
                    </div>
                    {msg.emergencyFlag && (
                      <span className="aha-emergency-badge">
                        ⚠️ Emergency Keywords Detected
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="aha-message aha-message-assistant">
                  <div className="aha-message-avatar">
                    <div className="aha-avatar-ai">🤖</div>
                  </div>
                  <div className="aha-message-content">
                    <div className="aha-message-bubble aha-typing">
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
            <div className={`aha-error ${error.includes("EMERGENCY") ? "aha-emergency" : ""}`}>
              {error}
            </div>
          )}
        </div>

        {/* Input Area */}
        <div className="aha-input-area">
          {!disclaimerAccepted && messages.length === 0 && (
            <div className="aha-input-notice">
              Please accept the medical disclaimer above to start chatting.
            </div>
          )}
          <div className="aha-input-wrapper">
            <input
              type="text"
              className="aha-input"
              placeholder="Ask me anything about health..."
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
              className="aha-send-btn"
              onClick={() => handleSendMessage(inputValue)}
              disabled={loading || !disclaimerAccepted || !inputValue.trim() || !conversationId}
              title="Send message"
            >
              {loading ? <Loader size={18} className="spinner" /> : <Send size={18} />}
            </button>
          </div>
          <p className="aha-input-hint">
            💡 Tip: Be specific about your symptoms or health concerns for better assistance.
          </p>
        </div>
      </div>

      {/* Footer with Continue Button */}
      <div className="aha-footer">
        <button
          className="aha-continue-btn"
          onClick={handleContinueToDashboard}
        >
          Continue to Dashboard
          <ChevronRight size={18} />
        </button>
        <p className="aha-footer-text">
          Questions? Visit our help center or contact support.
        </p>
      </div>
    </div>
  );
}
