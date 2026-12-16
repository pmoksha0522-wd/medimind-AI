import mongoose from "mongoose";

const chatFeedbackSchema = new mongoose.Schema(
  {
    feedbackId: {
      type: String,
      unique: true,
      required: true,
      index: true
    },
    messageId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ChatMessage",
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      required: true
    },
    feedback_text: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

const ChatFeedback = mongoose.model("ChatFeedback", chatFeedbackSchema);

export default ChatFeedback;
