/**
 * Chat Authentication Middleware
 * Verifies user authentication, role, and conversation ownership
 */

import ChatConversation from "../models/ChatConversation.js";
import User from "../models/User.js";

/**
 * Verify user is authenticated
 * Extends the standard protect middleware with chat-specific checks
 */
export const chatProtect = (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: "Not authenticated. Please login to access chatbot."
      });
    }

    // Standard JWTs carry the account key as `id`; Mongoose user documents use
    // `_id`. Keep both names available to every chatbot handler.
    req.user._id = req.user._id || req.user.id;
    if (!req.user._id) {
      return res.status(401).json({ message: "Invalid session. Please login again." });
    }

    // Ensure user role is valid for chatbot
    if (!["patient", "doctor", "admin"].includes(req.user.role)) {
      return res.status(403).json({
        message: "Invalid user role for chatbot access"
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Authentication error"
    });
  }
};

/**
 * Verify user owns the conversation or is authorized to view it
 * Checks both ownership and professional access
 */
export const verifyConversationOwnership = async (req, res, next) => {
  try {
    const conversationId = req.params.conversationId || req.params.id;
    if (!conversationId) {
      return res.status(400).json({ message: "Conversation ID is required." });
    }
    const userId = req.user._id;
    const userRole = req.user.role;

    // Find conversation
    const conversation = await ChatConversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found"
      });
    }

    // Check ownership based on role
    if (userRole === "patient") {
      // Patients can only access their own conversations
      if (conversation.patientId.toString() !== userId.toString()) {
        return res.status(403).json({
          message: "You don't have access to this conversation"
        });
      }
    } else if (userRole === "doctor") {
      // Doctors can only access conversations of their patients
      // This assumes a doctor-patient relationship is established
      // For now, we'll allow if they're assigned or if they own it
      const isAssignedDoctor =
        conversation.doctorId &&
        conversation.doctorId.toString() === userId.toString();

      if (!isAssignedDoctor) {
        return res.status(403).json({
          message: "You don't have access to this patient's conversation"
        });
      }
    } else if (userRole === "admin") {
      // Admins can access any conversation (for monitoring/analytics)
      // Keep track that an admin accessed this for audit purposes
    }

    // Attach conversation to request for use in controller
    req.conversation = conversation;
    next();
  } catch (error) {
    console.error("Error verifying conversation ownership:", error);
    return res.status(500).json({
      message: "Error verifying access"
    });
  }
};

/**
 * Verify user can create conversations
 * Patients can create their own, doctors/admins for patients
 */
export const verifyConversationCreation = async (req, res, next) => {
  try {
    const userRole = req.user.role;

    if (userRole === "patient") {
      // Patients create for themselves
      req.targetPatientId = req.user._id;
    } else if (userRole === "doctor" || userRole === "admin") {
      // Doctors/admins can create for specific patient
      const { patientId } = req.body;

      if (!patientId) {
        return res.status(400).json({
          message: "patientId required for doctor/admin"
        });
      }

      // Verify patient exists
      const patient = await User.findById(patientId);
      if (!patient || patient.role !== "patient") {
        return res.status(404).json({
          message: "Patient not found"
        });
      }

      req.targetPatientId = patientId;
    }

    next();
  } catch (error) {
    console.error("Error verifying conversation creation:", error);
    return res.status(500).json({
      message: "Error verifying permissions"
    });
  }
};

/**
 * Verify user is doctor or admin for protected routes
 */
export const verifyDoctorOrAdmin = (req, res, next) => {
  const userRole = req.user.role;

  if (!["doctor", "admin"].includes(userRole)) {
    return res.status(403).json({
      message: "Only doctors and admins can access this resource"
    });
  }

  next();
};

/**
 * Verify user is admin for admin-only routes
 */
export const verifyAdmin = (req, res, next) => {
  const userRole = req.user.role;

  if (userRole !== "admin") {
    return res.status(403).json({
      message: "Only admins can access this resource"
    });
  }

  next();
};

export default {
  chatProtect,
  verifyConversationOwnership,
  verifyConversationCreation,
  verifyDoctorOrAdmin,
  verifyAdmin
};
