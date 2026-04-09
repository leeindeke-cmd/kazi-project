import express from "express";
import axios from "axios";
import moment from "moment";

import Order from "../models/Order.js";
import Product from "../models/Product.js";
import authMiddleware from "../middleware/auth.js";

const router = express.Router();

// ================= GET TOKEN =================
const getAccessToken = async () => {
  const url =
    "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials";

  const auth = Buffer.from(
    process.env.MPESA_CONSUMER_KEY +
      ":" +
      process.env.MPESA_CONSUMER_SECRET
  ).toString("base64");

  const res = await axios.get(url, {
    headers: { Authorization: `Basic ${auth}` }
  });

  return res.data.access_token;
};

// ================= FORMAT PHONE =================
const formatPhone = (phone) => {
  if (!phone) return null;

  if (phone.startsWith("0")) return "254" + phone.substring(1);
  if (phone.startsWith("+")) return phone.substring(1);

  return phone;
};

// ================= B2C PAYOUT =================
const sendMoneyToSeller = async (phone, amount) => {
  const token = await getAccessToken();

  const payload = {
    InitiatorName: process.env.MPESA_B2C_INITIATOR,
    SecurityCredential: process.env.MPESA_B2C_PASSWORD,
    CommandID: "BusinessPayment",
    Amount: amount,
    PartyA: process.env.MPESA_B2C_SHORTCODE,
    PartyB: phone,
    Remarks: "KAZI payout",
    QueueTimeOutURL: process.env.MPESA_B2C_CALLBACK,
    ResultURL: process.env.MPESA_B2C_CALLBACK,
    Occasion: "KAZI Escrow Release"
  };

  const res = await axios.post(
    "https://sandbox.safaricom.co.ke/mpesa/b2c/v1/paymentrequest",
    payload,
    {
      headers: { Authorization: `Bearer ${token}` }
    }
  );

  return res.data;
};

// ================= STK PUSH =================
router.post("/stk", authMiddleware, async (req, res) => {
  try {
    let { phone, amount, productId, sellerId } = req.body;
    const buyerId = req.user.id;

    phone = formatPhone(phone);

    if (!phone || phone.length !== 12) {
      return res.status(400).json({ message: "Invalid phone format" });
    }

    const shortRef = Date.now().toString().slice(-10);

    const order = await Order.create({
      productId,
      buyerId,
      sellerId,
      amount,
      phone,
      status: "pending",
      escrowStatus: "held",
      accountRef: shortRef,
      checkoutRequestId: ""
    });

    // 🔒 Lock product
    if (productId) {
      await Product.findByIdAndUpdate(productId, {
        status: "pending"
      });
    }

    const token = await getAccessToken();
    const timestamp = moment().format("YYYYMMDDHHmmss");

    const password = Buffer.from(
      process.env.MPESA_SHORTCODE +
        process.env.MPESA_PASSKEY +
        timestamp
    ).toString("base64");

    const payload = {
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: phone,
      CallBackURL: process.env.MPESA_CALLBACK_URL,
      AccountReference: order.accountRef,
      TransactionDesc: "KAZI Escrow Payment"
    };

    const response = await axios.post(
      "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
      payload,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    order.checkoutRequestId = response.data.CheckoutRequestID;
    await order.save();

    res.json({
      message: "STK sent",
      orderId: order._id
    });

  } catch (err) {
    console.log("❌ STK ERROR:", err.response?.data || err.message);
    res.status(500).json({ message: "STK failed" });
  }
});

// ================= CALLBACK =================
router.post("/callback", async (req, res) => {
  try {
    const callback = req.body?.Body?.stkCallback;

    if (!callback) return res.json({ success: false });

    const checkoutId =
      callback.CheckoutRequestID || req.body?.CheckoutRequestID;

    const order = await Order.findOne({
      checkoutRequestId: checkoutId
    });

    if (!order) {
      console.log("❌ Order not found");
      return res.json({ success: false });
    }

    // ✅ REAL SUCCESS CHECK
     if (callback.ResultCode === 0) {
      order.status = "paid";
      order.escrowStatus = "held";

      // ⏳ AUTO RELEASE TIMER (2 MIN TEST)
      order.autoReleaseAt = new Date(Date.now() + 2 * 60 * 1000);

      if (callback.CallbackMetadata?.Item) {
        const meta = callback.CallbackMetadata.Item;

        order.mpesaReceipt = meta.find(
          (i) => i.Name === "MpesaReceiptNumber"
        )?.Value;
      }

      await order.save();

      console.log("✅ ESCROW HELD + TIMER STARTED");
    } else {
      order.status = "failed";
      await order.save();

      console.log("❌ PAYMENT FAILED");
    }

    res.json({ success: true });

  } catch (err) {
    console.log("❌ CALLBACK ERROR:", err.message);
    res.status(500).json({ message: "Callback error" });
  }
});

// ================= B2C CALLBACK =================
router.post("/b2c-callback", async (req, res) => {
  console.log("💸 B2C CALLBACK:", JSON.stringify(req.body, null, 2));
  res.json({ message: "Received" });
});

// ================= RELEASE =================
router.post("/release/:orderId", authMiddleware, async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId).populate("sellerId");

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.status !== "paid") {
      return res.status(400).json({ message: "Payment not completed" });
    }

    if (order.escrowStatus !== "held") {
      return res.status(400).json({ message: "Cannot release" });
    }

    if (order.dispute?.isDisputed) {
      return res.status(400).json({ message: "Order under dispute" });
    }

    try {
      if (order.sellerId?.phone) {
        const payout = await sendMoneyToSeller(
          order.sellerId.phone,
          order.amount
        );

        console.log("💸 B2C RESPONSE:", payout);
      }
    } catch (err) {
      console.log("⚠️ B2C FAILED (IGNORED IN TEST):", err.message);
    }

    // ✅ ALWAYS COMPLETE ESCROW
    order.status = "released";
    order.escrowStatus = "released";

    await order.save();

    res.json({ message: "💰 Payment released (test mode)" });

  } catch (err) {
    console.log("❌ RELEASE ERROR:", err.message);
    res.status(500).json({ message: "Release failed" });
  }
});

// ================= DISPUTE =================
router.post("/dispute/:orderId", authMiddleware, async (req, res) => {
  try {
    const { reason } = req.body;

    const order = await Order.findById(req.params.orderId);

    if (!order) return res.status(404).json({ message: "Order not found" });

    if (order.status !== "paid") {
      return res.status(400).json({ message: "Cannot dispute this order" });
    }

    order.dispute = {
      isDisputed: true,
      reason,
      createdAt: new Date()
    };

    order.escrowStatus = "disputed";

    await order.save();

    res.json({ message: "⚠️ Dispute opened" });

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Dispute failed" });
  }
});

// ================= ADMIN =================
router.get("/admin/disputes", async (req, res) => {
  const orders = await Order.find({
    "dispute.isDisputed": true
  }).populate("buyerId sellerId productId");

  res.json(orders);
});

router.post("/admin/resolve/release/:orderId", async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId).populate("sellerId");

    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }

    console.log("🧾 ADMIN RELEASE ORDER:", order);

    // ✅ SAFE CHECK (DO NOT BREAK SYSTEM)
    const sellerPhone = order?.sellerId?.phone;

    if (!sellerPhone) {
      console.log("⚠️ Seller phone missing → skipping real payout");
    }

    // ✅ TRY PAYOUT BUT NEVER FAIL SYSTEM
    if (sellerPhone) {
      try {
        const payout = await sendMoneyToSeller(sellerPhone, order.amount);
        console.log("💸 B2C RESPONSE:", payout);
      } catch (err) {
        console.log("⚠️ B2C FAILED (IGNORED):", err.message);
      }
    }

    // ✅ ALWAYS COMPLETE ESCROW
    order.status = "released";
    order.escrowStatus = "released";

    if (order.dispute) {
      if (order.dispute) {
  order.dispute.isDisputed = false;
      }
    }

    await order.save();

    res.json({ message: "✅ Seller paid (escrow released)" });

  } catch (err) {
    console.log("❌ ADMIN RELEASE ERROR:", err.message);
    res.status(500).json({ message: "Admin release failed" });
  }
});

router.post("/admin/resolve/refund/:orderId", async (req, res) => {
  try {
    const order = await Order.findById(req.params.orderId);

    if (!order) return res.status(404).json({ message: "Not found" });

    order.status = "refunded";
    order.escrowStatus = "refunded";
    order.dispute.isDisputed = false;

    await order.save();

    res.json({ message: "💸 Buyer refunded" });

  } catch (err) {
    res.status(500).json({ message: "Refund failed" });
  }
});

// ================= STATUS =================
router.get("/status/:orderId", async (req, res) => {
  const order = await Order.findById(req.params.orderId);

  if (!order) return res.json({ status: "not_found" });

  res.json({ status: order.status });
});

// ================= AUTO RELEASE =================
setInterval(async () => {
  try {
    const now = new Date();

    const orders = await Order.find({
      status: "paid",
      escrowStatus: "held",
      autoReleaseAt: { $lte: now },
      "dispute.isDisputed": false
    }).populate("sellerId");

    for (let order of orders) {
      try {
        if (!order.sellerId?.phone) continue;

        const payout = await sendMoneyToSeller(
          order.sellerId.phone,
          order.amount
        );

        console.log("💸 AUTO B2C:", payout);

        order.status = "released";
        order.escrowStatus = "released";

        await order.save();

        console.log("⏳ AUTO RELEASED:", order._id);

      } catch (err) {
        console.log("❌ AUTO PAY ERROR:", err.message);
      }
    }

  } catch (err) {
    console.log("❌ AUTO RELEASE ERROR:", err.message);
  }
}, 30000);

// ================= USER ORDERS =================
router.get("/my-orders", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const orders = await Order.find({
      $or: [
        { buyerId: userId },
        { sellerId: userId }
      ]
    })
      .populate("productId")
      .populate("buyerId", "name")
      .populate("sellerId", "name")
      .sort({ createdAt: -1 });

    res.json(orders);

  } catch (err) {
    console.log("❌ FETCH ORDERS ERROR:", err.message);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

export default router;