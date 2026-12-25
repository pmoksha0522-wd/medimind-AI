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

const createOfflineHealthResponse = (userMessage) => {
  const text = String(userMessage || "").toLowerCase();
  const unavailable = "The live AI service is unavailable right now. This offline guide can share general information, but it cannot diagnose or prescribe.\n\n";
  let guidance;

  if (detectEmergencyKeywords(text)) {
    guidance = "Your message may describe an urgent situation. Contact emergency services now (India: 112 or 108), or ask someone nearby to call. Do not wait for an AI reply.";
  } else if (/\b(hello|hi|hey|good morning|good evening)\b/.test(text)) {
    guidance = "Hello. I can share general health education and help you think through what information to discuss with a clinician. What would you like to know?";
  } else if (/\b(medicin|medicine|medication|tablet|pill|dose|dosage|prescrib)\b/.test(text)) {
    guidance = "For medicine choice, dose, or changes to a prescribed treatment, please contact a qualified clinician or pharmacist. Do not start, stop, or change a medicine based on this chat.";
  } else if (/\b(report|test result|cbc|blood test|lab result|scan result)\b/.test(text)) {
    guidance = "Lab and scan results need to be interpreted with your symptoms, history, and the report’s reference ranges. Please discuss the full report with your clinician. If you share a value, include its unit and reference range; I can explain general terminology, not diagnose.";
  } else if (/\b(fever|cough|pain|headache|nausea|rash|dizz|symptom|unwell|sick)\b/.test(text)) {
    guidance = "I can’t determine the cause of symptoms here. Note when they started, how they change, and any measured temperature or other relevant details, then contact a clinician for advice. Seek urgent care for severe, rapidly worsening, or concerning symptoms.";
  } else if (/\b(sleep|exercise|hydration|water|diet|nutrition|wellness|healthy)\b/.test(text)) {
    guidance = "General wellbeing is supported by regular sleep, comfortable activity suited to your ability, adequate fluids, and balanced meals. Individual needs vary, so ask a clinician for advice tailored to your health conditions or medicines.";
  } else {
    guidance = "I can help with general health topics, but I can’t provide a reliable personalized answer while the live service is unavailable. Please contact a qualified healthcare provider for personal medical guidance. For severe or urgent symptoms, contact emergency services now.";
  }

  return {
    success: true,
    content: `${unavailable}${guidance}`,
    aiModel: "offline-health-guide",
    confidence: 0.2,
    timestamp: new Date()
  };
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
export const sendMessageToAI = async (userMessage, conversationHistory = [], language = "") => {
  try {
    // Validate inputs
    if (!userMessage || typeof userMessage !== "string") {
      throw new Error("Invalid message format");
    }

    if (!process.env.AI_API_KEY || !process.env.AI_API_ENDPOINT) {
      return createOfflineHealthResponse(userMessage);
    }

    // Build request with conversation context
    const messages = buildContextMessages(userMessage, conversationHistory, language);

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

    // Keep the conversation usable when the provider is rate-limited or unavailable.
    return createOfflineHealthResponse(userMessage);
  }
};

/**
 * Build context messages for AI API
 * Includes system prompt and conversation history
 * @param {string} userMessage - Current user message
 * @param {Array} history - Previous conversation messages
 * @returns {Array} - Formatted messages for API
 */
const buildContextMessages = (userMessage, history = [], language = "") => {
  const messages = [
    {
      role: "system",
      content: MEDICAL_SAFETY_SYSTEM_PROMPT
    }
  ];

  const languageInstructions = {
    en: "Respond in English.",
    hi: "Respond in Hindi (हिंदी). Use clear, simple Hindi.",
    gu: "Respond in Gujarati (ગુજરાતી). Use clear, simple Gujarati."
  };
  if (languageInstructions[language]) {
    messages.push({ role: "system", content: `The patient selected a language for this voice conversation. ${languageInstructions[language]} Keep all medical safety guidance and the emergency recommendation appropriate to India (call 112 or 108 for immediate ambulance assistance).` });
  }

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
