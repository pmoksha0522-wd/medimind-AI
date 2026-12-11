/**
 * Chatbot Routes
 * Defines all API endpoints for the AI Health Assistant Chatbot
 */

import express from "express";
import { protect, allowRoles } from "../middleware/authMiddleware.js";
import {
  chatProtect,
  verifyConversationOwnership,
  verifyConversationCreation,
  verifyDoctorOrAdmin,
  verifyAdmin
} from "../middleware/chatAuth.js";
import {
  startConversation,
  getUserConversations,
  getConversation,
  sendMessage,
  deleteConversation,
  getDoctorConversations,
  reviewMessage,
  getAdminAnalytics,
  submitFeedback
} from "../controllers/chatbotController.js";

const router = express.Router();

// Apply chat protection to all routes
router.use(protect, chatProtect);

// ==================== PATIENT & GENERAL ROUTES ====================

/**
 * Start a new conversation
 * POST /api/chatbot/conversations
 * Access: Patients, Doctors (for patients), Admins
 */
router.post(
  "/conversations",
  verifyConversationCreation,
  startConversation
);

/**
 * Get user's conversations
 * GET /api/chatbot/conversations
 * Access: All authenticated users (filtered by role)
 */
router.get("/conversations", getUserConversations);

/**
 * Get specific conversation with messages
 * GET /api/chatbot/conversations/:id
 * Access: Conversation owner, assigned doctor, admin
 */
router.get(
  "/conversations/:id",
  verifyConversationOwnership,
  getConversation
);

/**
 * Send message in conversation
 * POST /api/chatbot/conversations/:id/messages
 * Access: Conversation owner, assigned doctor
 */
router.post(
  "/conversations/:id/messages",
  verifyConversationOwnership,
  sendMessage
);

/**
 * Delete conversation
 * DELETE /api/chatbot/conversations/:id
 * Access: Conversation owner, admin
 */
router.delete(
  "/conversations/:id",
  verifyConversationOwnership,
  deleteConversation
);

/**
 * Submit feedback for a message
 * POST /api/chatbot/feedback
 * Access: All authenticated users
 */
router.post("/feedback", submitFeedback);

// ==================== DOCTOR ROUTES ====================

/**
 * Get conversations for doctor review
 * GET /api/chatbot/doctor/conversations
 * Access: Doctors, Admins
 */
router.get(
  "/doctor/conversations",
  verifyDoctorOrAdmin,
  getDoctorConversations
);

/**
 * Mark message as reviewed (doctor action)
 * PUT /api/chatbot/messages/:messageId/review
 * Access: Doctors, Admins
 */
router.put(
  "/messages/:messageId/review",
  verifyDoctorOrAdmin,
  reviewMessage
);

// ==================== ADMIN ROUTES ====================

/**
 * Get admin analytics
 * GET /api/chatbot/admin/analytics
 * Access: Admins only
 */
router.get(
  "/admin/analytics",
  verifyAdmin,
  getAdminAnalytics
);

export default router;
