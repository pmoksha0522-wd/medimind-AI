/**
 * Chatbot Controller
 * Handles all chatbot-related business logic
 */

import { randomUUID } from "crypto";
import mongoose from "mongoose";
import ChatConversation from "../models/ChatConversation.js";
import ChatMessage from "../models/ChatMessage.js";
import ChatFeedback from "../models/ChatFeedback.js";
import User from "../models/User.js";
import {
  sendMessageToAI,
  detectEmergencyKeywords,
  extractSymptoms,
  generateConversationSummary
} from "../services/aiService.js";

const generateId = () => `${Math.random().toString(36).substr(2, 9)}_${Date.now()}`;

/**
 * Start a new conversation
 * POST /api/chatbot/conversations
 */
export const startConversation = async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role;

    // Determine patient ID based on role
    let patientId;
    if (userRole === "patient") {
      patientId = userId;
    } else if (userRole === "doctor" || userRole === "admin") {
      const { patientId: bodyPatientId } = req.body;
      if (!bodyPatientId) {
        return res.status(400).json({
          message: "patientId required for doctors and admins"
        });
      }
      patientId = bodyPatientId;
    } else {
      return res.status(403).json({
        message: "Invalid role for starting conversation"
      });
    }

    // Verify patient exists
    const patient = await User.findById(patientId);
    if (!patient) {
      return res.status(404).json({
        message: "Patient not found"
      });
    }

    // Create new conversation
    const conversationId = `conv_${generateId()}`;
    const newConversation = new ChatConversation({
      conversationId,
      patientId,
      doctorId: userRole === "doctor" ? userId : null,
      messages: [],
      status: "active",
      title: `Chat with AI Assistant - ${new Date().toLocaleDateString()}`
    });

    await newConversation.save();

    res.status(201).json({
      success: true,
      message: "Conversation started successfully",
      conversation: {
        _id: newConversation._id,
        conversationId: newConversation.conversationId,
        patientId: newConversation.patientId,
        status: newConversation.status,
        createdAt: newConversation.createdAt
      }
    });
  } catch (error) {
    console.error("Error starting conversation:", error);
    res.status(500).json({
      message: "Failed to start conversation"
    });
  }
};

/**
 * Get user's conversations
 * GET /api/chatbot/conversations
 */
export const getUserConversations = async (req, res) => {
  try {
    const userId = req.user._id;
    const userRole = req.user.role;

    let query = {};

    if (userRole === "patient") {
      query.patientId = userId;
    } else if (userRole === "doctor") {
      query.doctorId = userId;
    } else if (userRole === "admin") {
      // Admins see all conversations
    } else {
      return res.status(403).json({
        message: "Invalid role"
      });
    }

    const conversations = await ChatConversation.find(query)
      .populate("patientId", "name email")
      .populate("doctorId", "name email")
      .sort({ lastMessageTimestamp: -1 })
      .limit(50);

    res.json({
      success: true,
      count: conversations.length,
      conversations
    });
  } catch (error) {
    console.error("Error fetching conversations:", error);
    res.status(500).json({
      message: "Failed to fetch conversations"
    });
  }
};

/**
 * Get specific conversation with messages
 * GET /api/chatbot/conversations/:id
 */
export const getConversation = async (req, res) => {
  try {
    const { id } = req.params;

    // Use middleware-verified conversation
    const conversation = req.conversation;

    // Get all messages
    const messages = await ChatMessage.find({
      conversationId: conversation._id
    })
      .populate("senderId", "name email role")
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      conversation: {
        _id: conversation._id,
        conversationId: conversation.conversationId,
        patientId: conversation.patientId,
        status: conversation.status,
        emergencyFlagRaised: conversation.emergencyFlagRaised,
        summary: conversation.summary,
        createdAt: conversation.createdAt,
        messages: messages
      }
    });
  } catch (error) {
    console.error("Error fetching conversation:", error);
    res.status(500).json({
      message: "Failed to fetch conversation"
    });
  }
};

/**
 * Send message in conversation
 * POST /api/chatbot/conversations/:id/messages
 */
export const sendMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, language } = req.body;
    const userId = req.user._id;
    const userRole = req.user.role;

    // Validate input
    if (!content || typeof content !== "string" || content.trim().length === 0) {
      return res.status(400).json({
        message: "Message content is required"
      });
    }

    if (content.length > 5000) {
      return res.status(400).json({
        message: "Message is too long (max 5000 characters)"
      });
    }

    const conversation = req.conversation;

    // Check if conversation is active
    if (conversation.status !== "active") {
      return res.status(400).json({
        message: "Cannot send message to closed/archived conversation"
      });
    }

    // Create user message
    const userMessageId = `msg_${generateId()}`;
    const userMessage = new ChatMessage({
      messageId: userMessageId,
      conversationId: conversation._id,
      senderId: userId,
      senderRole: userRole === "patient" ? "patient" : "doctor",
      messageType: "text",
      content: content.trim(),
      symptoms: userRole === "patient" ? extractSymptoms(content) : []
    });

    await userMessage.save();

    // Add to conversation
    conversation.messages.push(userMessage._id);

    // Check for emergency keywords
    const isEmergency = detectEmergencyKeywords(content);
    if (isEmergency) {
      conversation.emergencyFlagRaised = true;
    }

    // Get AI response (only for patient messages)
    let aiMessageId = null;
    let aiMessage = null;

    if (userRole === "patient") {
      try {
        // Get conversation history for context
        const conversationMessages = await ChatMessage.find({
          conversationId: conversation._id
        }).sort({ createdAt: -1 });

        // Send to AI service
        const aiResponse = await sendMessageToAI(
          content,
          conversationMessages,
          language
        );

        if (aiResponse.success) {
          aiMessageId = `msg_${generateId()}`;
          aiMessage = new ChatMessage({
            messageId: aiMessageId,
            conversationId: conversation._id,
            senderId: new mongoose.Types.ObjectId("000000000000000000000001"), // AI system ID
            senderRole: "ai_assistant",
            messageType: isEmergency ? "emergency_warning" : "suggestion",
            content: aiResponse.content,
            aiModel: aiResponse.aiModel,
            confidence: aiResponse.confidence,
            flag_for_review: isEmergency
          });

          await aiMessage.save();
          conversation.messages.push(aiMessage._id);
        } else {
          // AI service failed, create fallback message
          aiMessageId = `msg_${generateId()}`;
          aiMessage = new ChatMessage({
            messageId: aiMessageId,
            conversationId: conversation._id,
            senderId: new mongoose.Types.ObjectId("000000000000000000000001"),
            senderRole: "ai_assistant",
            messageType: "text",
            content:
              aiResponse.content ||
              "I'm having trouble processing your message right now.",
            aiModel: "fallback"
          });

          await aiMessage.save();
          conversation.messages.push(aiMessage._id);
        }
      } catch (aiError) {
        console.error("Error getting AI response:", aiError);
        // Continue without AI response - user message was saved
      }
    }

    // Update conversation
    conversation.lastMessageTimestamp = new Date();
    if (userRole === "patient" && userMessage.symptoms.length > 0) {
      conversation.summary = generateConversationSummary(
        await ChatMessage.find({ conversationId: conversation._id })
      );
    }

    await conversation.save();

    // Return response
    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: {
        userMessage: {
          _id: userMessage._id,
          messageId: userMessage.messageId,
          content: userMessage.content,
          senderRole: userMessage.senderRole,
          symptoms: userMessage.symptoms,
          createdAt: userMessage.createdAt
        },
        aiMessage: aiMessage
          ? {
              _id: aiMessage._id,
              messageId: aiMessage.messageId,
              content: aiMessage.content,
              senderRole: aiMessage.senderRole,
              aiModel: aiMessage.aiModel,
              confidence: aiMessage.confidence,
              flag_for_review: aiMessage.flag_for_review,
              createdAt: aiMessage.createdAt
            }
          : null,
        emergencyFlagRaised: conversation.emergencyFlagRaised,
        conversationStatus: conversation.status
      }
    });
  } catch (error) {
    console.error("Error sending message:", error);
    res.status(500).json({
      message: "Failed to send message"
    });
  }
};

/**
 * Delete conversation
 * DELETE /api/chatbot/conversations/:id
 */
export const deleteConversation = async (req, res) => {
  try {
    const conversation = req.conversation;

    // Delete all messages in conversation
    await ChatMessage.deleteMany({ conversationId: conversation._id });

    // Delete all feedback
    await ChatFeedback.deleteMany({
      messageId: { $in: conversation.messages }
    });

    // Delete conversation
    await ChatConversation.findByIdAndDelete(conversation._id);

    res.json({
      success: true,
      message: "Conversation deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting conversation:", error);
    res.status(500).json({
      message: "Failed to delete conversation"
    });
  }
};

/**
 * Get conversations for doctor review
 * GET /api/chatbot/doctor/conversations
 */
export const getDoctorConversations = async (req, res) => {
  try {
    const doctorId = req.user._id;

    // Get conversations assigned to this doctor or flagged for review
    const conversations = await ChatConversation.find({
      $or: [
        { doctorId: doctorId },
        { emergencyFlagRaised: true } // Doctors see emergency-flagged conversations
      ]
    })
      .populate("patientId", "name email age gender")
      .populate("messages", "content senderRole flag_for_review")
      .sort({ lastMessageTimestamp: -1 });

    // Get flagged messages for review
    const flaggedMessages = await ChatMessage.find({
      flag_for_review: true,
      reviewed: false,
      conversationId: { $in: conversations.map(c => c._id) }
    })
      .populate("conversationId", "conversationId")
      .populate("senderId", "name role");

    res.json({
      success: true,
      conversations: conversations,
      flaggedMessages: flaggedMessages
    });
  } catch (error) {
    console.error("Error fetching doctor conversations:", error);
    res.status(500).json({
      message: "Failed to fetch conversations"
    });
  }
};

/**
 * Mark message as reviewed (doctor action)
 * PUT /api/chatbot/messages/:messageId/review
 */
export const reviewMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { notes } = req.body;
    const doctorId = req.user._id;

    const message = await ChatMessage.findById(messageId);
    if (!message) {
      return res.status(404).json({
        message: "Message not found"
      });
    }

    message.reviewed = true;
    message.reviewedBy = doctorId;
    message.reviewedAt = new Date();

    await message.save();

    // If there's a note, add it as a doctor message
    if (notes) {
      const noteMessageId = `msg_${generateId()}`;
      const noteMessage = new ChatMessage({
        messageId: noteMessageId,
        conversationId: message.conversationId,
        senderId: doctorId,
        senderRole: "doctor",
        messageType: "text",
        content: notes
      });

      await noteMessage.save();

      const conversation = await ChatConversation.findById(
        message.conversationId
      );
      conversation.messages.push(noteMessage._id);
      conversation.doctorId = doctorId;
      await conversation.save();
    }

    res.json({
      success: true,
      message: "Message reviewed"
    });
  } catch (error) {
    console.error("Error reviewing message:", error);
    res.status(500).json({
      message: "Failed to review message"
    });
  }
};

/**
 * Get admin analytics
 * GET /api/chatbot/admin/analytics
 */
export const getAdminAnalytics = async (req, res) => {
  try {
    // Total conversations
    const totalConversations = await ChatConversation.countDocuments();

    // Active conversations
    const activeConversations = await ChatConversation.countDocuments({
      status: "active"
    });

    // Emergency-flagged conversations
    const emergencyFlagged = await ChatConversation.countDocuments({
      emergencyFlagRaised: true
    });

    // Total messages
    const totalMessages = await ChatMessage.countDocuments();

    // AI-generated messages
    const aiMessages = await ChatMessage.countDocuments({
      senderRole: "ai_assistant"
    });

    // Messages flagged for review
    const flaggedForReview = await ChatMessage.countDocuments({
      flag_for_review: true
    });

    // Messages reviewed
    const reviewed = await ChatMessage.countDocuments({
      reviewed: true
    });

    // Average conversation length
    const conversationStats = await ChatConversation.aggregate([
      {
        $group: {
          _id: null,
          avgMessageCount: { $avg: { $size: "$messages" } },
          maxMessageCount: { $max: { $size: "$messages" } }
        }
      }
    ]);

    // Most common symptoms
    const symptoms = await ChatMessage.aggregate([
      { $match: { symptoms: { $exists: true, $ne: [] } } },
      { $unwind: "$symptoms" },
      { $group: { _id: "$symptoms", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    // Conversations by status
    const conversationsByStatus = await ChatConversation.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);

    res.json({
      success: true,
      analytics: {
        conversations: {
          total: totalConversations,
          active: activeConversations,
          emergencyFlagged: emergencyFlagged,
          avgLength:
            conversationStats[0]?.avgMessageCount || 0,
          byStatus: conversationsByStatus
        },
        messages: {
          total: totalMessages,
          aiGenerated: aiMessages,
          flaggedForReview: flaggedForReview,
          reviewed: reviewed
        },
        symptoms: symptoms,
        systemStatus: {
          chatbotEnabled: process.env.CHATBOT_ENABLED === "true",
          timestamp: new Date()
        }
      }
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    res.status(500).json({
      message: "Failed to fetch analytics"
    });
  }
};

/**
 * Submit feedback for a message
 * POST /api/chatbot/feedback
 */
export const submitFeedback = async (req, res) => {
  try {
    const { messageId, rating, feedback_text } = req.body;
    const userId = req.user._id;

    // Validate rating
    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5"
      });
    }

    // Verify message exists
    const message = await ChatMessage.findById(messageId);
    if (!message) {
      return res.status(404).json({
        message: "Message not found"
      });
    }

    // Create feedback
    const feedbackId = `fb_${generateId()}`;
    const feedback = new ChatFeedback({
      feedbackId,
      messageId,
      userId,
      rating,
      feedback_text: feedback_text || ""
    });

    await feedback.save();

    res.status(201).json({
      success: true,
      message: "Feedback submitted successfully"
    });
  } catch (error) {
    console.error("Error submitting feedback:", error);
    res.status(500).json({
      message: "Failed to submit feedback"
    });
  }
};

export default {
  startConversation,
  getUserConversations,
  getConversation,
  sendMessage,
  deleteConversation,
  getDoctorConversations,
  reviewMessage,
  getAdminAnalytics,
  submitFeedback
};
