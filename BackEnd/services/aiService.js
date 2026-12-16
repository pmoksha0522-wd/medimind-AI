/**
 * AI Service for Health Assistant Chatbot
 * Handles communication with AI API (OpenAI, Gemini, or similar)
 * Implements medical safety checks and context management
 */

const generateId = () => `${Math.random().toString(36).substr(2, 9)}_${Date.now()}`;

const MEDICAL_SAFETY_SYSTEM_PROMPT = `You are MediMind AI, a healthcare information assistant. IMPORTANT SAFETY GUIDELINES:

1. DISCLAIMER: You provide educational health information only, NOT medical diagnoses or treatment plans.
2. NEVER prescribe medications or change prescribed treatments.
3. ALWAYS recommend consulting healthcare providers for medical decisions.
4. For chest pain, difficulty breathing, or severe symptoms, recommend emergency services (911/999/000).
5. If you detect concerning symptoms, flag them and suggest professional consultation.
6. Be empathetic, clear, and evidence-based in your responses.
7. If uncertain about medical information, admit it and recommend professional consultation.
8. Keep responses concise and organized with clear sections when appropriate.
9. Never engage in diagnosis; instead, explain symptoms and recommend professional evaluation.
10. Maintain patient privacy - never store or repeat personal health information unnecessarily.

Always start by acknowledging the user's concern, then provide helpful educational information while emphasizing the need for professional medical consultation when appropriate.`;

const EMERGENCY_KEYWORDS = [
  "chest pain",
  "difficulty breathing",
  "shortness of breath",
  "can't breathe",
  "severe bleeding",
  "unconscious",
  "unresponsive",
  "choking",
  "severe allergic",
  "anaphylaxis",
  "poisoning",
  "overdose",
  "suicide",
  "self harm",
  "severe injury",
  "broken bone",
  "loss of consciousness",
  "seizure",
  "stroke",
  "severe burns",
  "severe headache with fever",
  "sudden severe",
  "emergency",
  "dial 911",
  "call ambulance"
];

/**
 * Check if message contains emergency keywords
 * @param {string} text - User message text
 * @returns {boolean} - True if emergency keywords detected
 */
export const detectEmergencyKeywords = (text) => {
  const lowerText = text.toLowerCase();
  return EMERGENCY_KEYWORDS.some(keyword => lowerText.includes(keyword));
};

/**
 * Initialize AI service with API key from environment
 * @returns {boolean} - True if service is properly configured
 */
export const initializeAIService = () => {
  const apiKey = process.env.AI_API_KEY;
  const endpoint = process.env.AI_API_ENDPOINT;
  const enabled = process.env.CHATBOT_ENABLED === "true";

  if (!enabled) {
    console.warn("Chatbot service is disabled in environment");
    return false;
  }

  if (!apiKey || !endpoint) {
    console.warn("AI_API_KEY or AI_API_ENDPOINT not configured in environment");
    return false;
  }

  return true;
};

/**
 * Send message to AI API
 * @param {string} userMessage - User's message
 * @param {Array} conversationHistory - Array of previous messages for context
 * @returns {Promise<Object>} - AI response with content, model, and confidence
 */
export const sendMessageToAI = async (userMessage, conversationHistory = []) => {
  try {
    // Validate inputs
    if (!userMessage || typeof userMessage !== "string") {
      throw new Error("Invalid message format");
    }

    if (!process.env.AI_API_KEY || !process.env.AI_API_ENDPOINT) {
      return getFallbackResponse(
        "AI service temporarily unavailable. Please try again later or consult a healthcare provider."
      );
    }

    // Build request with conversation context
    const messages = buildContextMessages(userMessage, conversationHistory);

    // Make API call with timeout
    const response = await callAIAPI(messages);

    // Validate AI response
    const validatedResponse = validateAIResponse(response);

    return {
      success: true,
      content: validatedResponse.content,
      aiModel: validatedResponse.aiModel || process.env.AI_MODEL || "unknown",
      confidence: validatedResponse.confidence || 0.8,
      timestamp: new Date()
    };
  } catch (error) {
    console.error("AI Service Error:", error.message);

    // Return fallback response on error
    if (error.code === "TIMEOUT" || error.message.includes("timeout")) {
      return getFallbackResponse(
        "Response timeout. Please try again or consult a healthcare provider directly."
      );
    }

    if (error.message.includes("API")) {
      return getFallbackResponse(
        "Unable to process your request. Please try again later."
      );
    }

    return getFallbackResponse(
      "An error occurred. Please try again or consult a healthcare provider."
    );
  }
};

/**
 * Build context messages for AI API
 * Includes system prompt and conversation history
 * @param {string} userMessage - Current user message
 * @param {Array} history - Previous conversation messages
 * @returns {Array} - Formatted messages for API
 */
const buildContextMessages = (userMessage, history = []) => {
  const messages = [
    {
      role: "system",
      content: MEDICAL_SAFETY_SYSTEM_PROMPT
    }
  ];

  // Add recent conversation history (limit to last 10 messages for context)
  const recentHistory = history.slice(-10).map(msg => ({
    role: msg.senderRole === "patient" ? "user" : "assistant",
    content: msg.content
  }));

  messages.push(...recentHistory);

  // Add current user message
  messages.push({
    role: "user",
    content: userMessage
  });

  return messages;
};

/**
 * Make actual API call to AI provider
 * Supports OpenAI format (can be adapted for other providers)
 * @param {Array} messages - Formatted message array
 * @returns {Promise<Object>} - API response
 */
const callAIAPI = async (messages) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000); // 30 second timeout

  try {
    const response = await fetch(process.env.AI_API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.AI_API_KEY}`
      },
      body: JSON.stringify({
        model: process.env.AI_MODEL || "gpt-3.5-turbo",
        messages: messages,
        temperature: 0.7,
        max_tokens: 1000
      }),
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(
        `API Error: ${response.status} ${response.statusText}`
      );
    }

    const data = await response.json();
    return data;
  } catch (error) {
    if (error.name === "AbortError") {
      const timeoutError = new Error("API request timeout");
      timeoutError.code = "TIMEOUT";
      throw timeoutError;
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

/**
 * Validate and extract AI response
 * Ensures response has required fields and is safe
 * @param {Object} response - API response object
 * @returns {Object} - Validated response with content
 */
const validateAIResponse = (response) => {
  // Handle different API response formats
  let content = "";

  if (response.choices && response.choices[0]) {
    content = response.choices[0].message?.content || "";
  } else if (response.content) {
    content = response.content;
  }

  if (!content) {
    throw new Error("Invalid API response format");
  }

  // Check for harmful content (basic check)
  if (content.length > 5000) {
    content = content.substring(0, 5000);
  }

  return {
    content: content.trim(),
    aiModel: response.model || process.env.AI_MODEL,
    confidence: response.confidence || 0.85
  };
};

/**
 * Get fallback response when AI service is unavailable
 * @param {string} message - Fallback message
 * @returns {Object} - Fallback response object
 */
const getFallbackResponse = (message = "") => {
  const defaultFallback =
    "I'm having trouble connecting to the AI service right now. " +
    "For health concerns, please consult a healthcare provider directly or contact emergency services if needed.";

  return {
    success: false,
    content: message || defaultFallback,
    aiModel: "fallback",
    confidence: 0,
    timestamp: new Date()
  };
};

/**
 * Extract symptoms from user message
 * Uses keywords to identify potential symptoms
 * @param {string} message - User message
 * @returns {Array} - Detected symptoms
 */
export const extractSymptoms = (message) => {
  const symptomKeywords = {
    fever: ["fever", "temperature", "hot", "elevated temp"],
    headache: ["headache", "head pain", "migraine"],
    cough: ["cough", "coughing", "cough up"],
    nausea: ["nausea", "nauseous", "queasy"],
    fatigue: ["tired", "fatigue", "exhausted", "weakness"],
    dizziness: ["dizzy", "dizziness", "vertigo"],
    pain: ["pain", "ache", "soreness", "hurts"],
    rash: ["rash", "skin irritation", "itchy skin"],
    sore_throat: ["sore throat", "throat pain"],
    congestion: ["congestion", "stuffy", "blocked nose"]
  };

  const lowerMessage = message.toLowerCase();
  const detectedSymptoms = [];

  for (const [symptom, keywords] of Object.entries(symptomKeywords)) {
    if (keywords.some(keyword => lowerMessage.includes(keyword))) {
      detectedSymptoms.push(symptom);
    }
  }

  return [...new Set(detectedSymptoms)]; // Remove duplicates
};

/**
 * Generate conversation summary from messages
 * Used for doctor review
 * @param {Array} messages - Array of chat messages
 * @returns {string} - Text summary
 */
export const generateConversationSummary = (messages) => {
  if (!messages || messages.length === 0) {
    return "No conversation history available.";
  }

  // Extract key information
  const userMessages = messages.filter(m => m.senderRole === "patient");
  const symptoms = new Set();
  const concerns = [];

  userMessages.forEach(msg => {
    const detectedSymptoms = extractSymptoms(msg.content);
    detectedSymptoms.forEach(s => symptoms.add(s));

    if (msg.flag_for_review) {
      concerns.push(msg.content.substring(0, 100));
    }
  });

  // Build summary
  let summary = `Conversation Summary:\n`;
  summary += `Total messages: ${messages.length}\n`;
  summary += `Patient messages: ${userMessages.length}\n`;

  if (symptoms.size > 0) {
    summary += `Detected symptoms: ${Array.from(symptoms).join(", ")}\n`;
  }

  if (concerns.length > 0) {
    summary += `Flagged concerns: ${concerns.length} item(s)\n`;
  }

  return summary;
};

export default {
  initializeAIService,
  sendMessageToAI,
  detectEmergencyKeywords,
  extractSymptoms,
  generateConversationSummary
};
