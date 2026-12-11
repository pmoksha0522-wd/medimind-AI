import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Send, AlertCircle, Loader } from "lucide-react";
import "../styles/Chatbot.css";

export default function ChatInterface({ conversationId }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [emergencyFlag, setEmergencyFlag] = useState(false);
  const messagesEndRef = useRef(null);

  // Suggested questions for new conversations
  const suggestedQuestions = [
    "What are common symptoms of flu?",
    "How can I improve my sleep quality?",
    "When should I see a doctor?",
    "What are healthy eating habits?"
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversation messages
  useEffect(() => {
    if (conversationId) {
      loadConversation();
    }
  }, [conversationId]);

  const loadConversation = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await axios.get(
        `http://localhost:5000/api/chatbot/conversations/${conversationId}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setMessages(response.data.conversation.messages || []);
      setEmergencyFlag(response.data.conversation.emergencyFlagRaised);
      setError(null);
    } catch (err) {
      console.error("Error loading conversation:", err);
      setError("Failed to load conversation");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!inputValue.trim()) return;

    // Add user message immediately for better UX
    const userMessage = {
      _id: `temp_${Date.now()}`,
      content: inputValue,
      senderRole: "patient",
      createdAt: new Date().toISOString(),
      senderId: { name: "You" }
    };

    setMessages([...messages, userMessage]);
    setInputValue("");
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `http://localhost:5000/api/chatbot/conversations/${conversationId}/messages`,
        { content: inputValue },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      // Replace temp message with actual message
      const newMessages = messages.filter(m => m._id !== userMessage._id);

      // Add actual user message
      newMessages.push({
        ...response.data.data.userMessage,
        senderId: { name: "You" }
      });

      // Add AI response if available
      if (response.data.data.aiMessage) {
        newMessages.push({
          ...response.data.data.aiMessage,
          senderId: { name: "MediMind AI" }
        });
      }

      setMessages(newMessages);

      if (response.data.data.emergencyFlagRaised) {
        setEmergencyFlag(true);
      }
    } catch (err) {
      console.error("Error sending message:", err);
      // Remove temp message on error
      setMessages(messages);
      setError(
        err.response?.data?.message || "Failed to send message. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestedQuestion = (question) => {
    setInputValue(question);
  };

  return (
    <div className="chat-interface">
      {/* Safety Banner */}
      <div className="chat-safety-banner">
        <AlertCircle size={18} />
        <span>
          MediMind AI provides educational information only, not medical diagnoses.
          Always consult a healthcare provider for medical decisions.
        </span>
      </div>

      {/* Emergency Warning */}
      {emergencyFlag && (
        <div className="emergency-warning">
          <AlertCircle size={20} />
          <div>
            <strong>Emergency Warning Raised</strong>
            <p>
              Serious symptoms detected. If experiencing an emergency, call 911
              or your emergency services immediately.
            </p>
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty-state">
            <h3>Start a conversation</h3>
            <p>Ask MediMind AI any health-related questions</p>
            <div className="suggested-questions">
              {suggestedQuestions.map((question, idx) => (
                <button
                  key={idx}
                  className="suggested-btn"
                  onClick={() => handleSuggestedQuestion(question)}
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((message, idx) => (
              <div
                key={idx}
                className={`message-bubble ${message.senderRole === "patient"
                  ? "user-message"
                  : "ai-message"
                  }`}
              >
                <div className="message-header">
                  <span className="sender-name">
                    {message.senderId?.name || "Unknown"}
                  </span>
                  {message.flag_for_review && (
                    <span className="flag-badge">Flagged for Review</span>
                  )}
                </div>
                <div className="message-content">{message.content}</div>
                <div className="message-footer">
                  <span className="message-time">
                    {new Date(message.createdAt).toLocaleTimeString()}
                  </span>
                  {message.confidence && (
                    <span className="confidence-score">
                      Confidence: {(message.confidence * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </>
        )}

        {loading && (
          <div className="message-bubble ai-message loading">
            <Loader size={20} className="spinner" />
            <span>AI Assistant is thinking...</span>
          </div>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className="chat-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="chat-input-form">
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="Type your health question..."
          disabled={loading}
          maxLength={5000}
          className="chat-input"
        />
        <button type="submit" disabled={loading || !inputValue.trim()} className="send-btn">
          {loading ? <Loader size={20} className="spinner" /> : <Send size={20} />}
        </button>
      </form>
    </div>
  );
}
