import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product"
    },
    buyerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },
    amount: Number,
    phone: String,

    status: {
      type: String,
      default: "pending"
    },

    escrowStatus: {
      type: String,
      default: "held" // held → released → disputed
    },

    accountRef: String,

    checkoutRequestId: {
      type: String,
      index: true
    },

    mpesaReceipt: String,

    // ✅ AUTO RELEASE TIMER
    autoReleaseAt: Date,

    // ✅ DISPUTE
    dispute: {
      isDisputed: { type: Boolean, default: false },
      reason: String,
      createdAt: Date
    }
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);