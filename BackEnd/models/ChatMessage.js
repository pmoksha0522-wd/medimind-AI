import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    messageId: {
      type: String,
      unique: true,
      required: true,
      index: true
    },
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatConversation",
      required: true,
      index: true
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    senderRole: {
      type: String,
      enum: ["patient", "ai_assistant", "doctor", "admin"],
      required: true
    },
    messageType: {
      type: String,
      enum: ["text", "emergency_warning", "suggestion", "system"],
      default: "text"
    },
    content: {
      type: String,
      required: true
    },
    aiModel: {
      type: String,
      default: null
    },
    confidence: {
      type: Number,
      min: 0,
      max: 1,
      default: null
    },
    symptoms: [
      {
        type: String
      }
    ],
    flag_for_review: {
      type: Boolean,
      default: false
    },
    reviewed: {
      type: Boolean,
      default: false
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

const ChatMessage = mongoose.model("ChatMessage", chatMessageSchema);

export default ChatMessage;
