import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  chatId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Chat",
    required: true
  },

  sender: { // ✅ FIXED (was senderId)
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },

  text: String,

  image: String,
  audio: String,

  status: {
    type: String,
    default: "sent" // sent, delivered, seen
  }

}, { timestamps: true });

export default mongoose.model("Message", messageSchema);