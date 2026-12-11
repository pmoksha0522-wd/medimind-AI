import mongoose from "mongoose";

const chatConversationSchema = new mongoose.Schema(
  {
    conversationId: {
      type: String,
      unique: true,
      required: true,
      index: true
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    messages: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ChatMessage"
      }
    ],
    status: {
      type: String,
      enum: ["active", "archived", "closed"],
      default: "active"
    },
    emergencyFlagRaised: {
      type: Boolean,
      default: false
    },
    lastMessageTimestamp: {
      type: Date,
      default: Date.now
    },
    summary: {
      type: String,
      default: null
    },
    title: {
      type: String,
      default: "New Conversation"
    }
  },
  { timestamps: true }
);

const ChatConversation = mongoose.model("ChatConversation", chatConversationSchema);

export default ChatConversation;
