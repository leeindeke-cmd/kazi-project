import mongoose from "mongoose";

const chatSchema = new mongoose.Schema({
  users: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    }
  ],

  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    default: null
  }

}, { timestamps: true }); // ✅ REQUIRED

export default mongoose.model("Chat", chatSchema);