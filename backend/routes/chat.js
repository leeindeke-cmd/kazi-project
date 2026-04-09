import express from "express";
import authMiddleware from "../middleware/auth.js";
import User from "../models/User.js";
import multer from "multer";
import path from "path";

const router = express.Router();

import Chat from "../models/Chat.js";
import Message from "../models/Message.js";

// ================= FILE UPLOAD =================
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) =>
    cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// ================= CREATE CHAT =================
router.post("/", authMiddleware, async (req, res) => {
  try {
    const { sellerId, productId } = req.body;
    const buyerId = req.user.id;

    if (!sellerId || buyerId === sellerId) {
      return res.status(400).json({ message: "Invalid data" });
    }

    let chat;

    if (productId) {
      chat = await Chat.findOne({
        users: { $all: [buyerId, sellerId] },
        productId
      });
    } else {
      chat = await Chat.findOne({
        users: { $all: [buyerId, sellerId] },
        productId: null
      });
    }

    if (!chat) {
      chat = await Chat.create({
        users: [buyerId, sellerId],
        productId: productId || null
      });
    }

    res.json(chat);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Chat error" });
  }
});

// ================= GET CHATS =================
router.get("/", authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;

    const chats = await Chat.find({ users: userId })
      .sort({ updatedAt: -1 });

    const fullChats = await Promise.all(
      chats.map(async (chat) => {
        const otherUserId = chat.users.find(u => u !== userId);

        const otherUser = await User.findById(otherUserId)
          .select("_id name image");

        const lastMessage = await Message.findOne({
          chatId: chat._id
        }).sort({ createdAt: -1 });

        // ✅ FIXED unread count
        const unreadCount = await Message.countDocuments({
          chatId: chat._id,
          sender: { $ne: userId },
          status: { $ne: "seen" }
        });

        return {
          ...chat._doc,
          otherUser,
          lastMessage,
          unreadCount
        };
      })
    );

    res.json(fullChats);
  } catch (err) {
    console.log(err);
    res.json([]);
  }
});

// ================= GET SINGLE CHAT =================
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const chat = await Chat.findById(req.params.id);
    if (!chat) return res.status(404).json({ message: "Chat not found" });

    const messages = await Message.find({ chatId: req.params.id })
      .sort({ createdAt: 1 });

    const users = await User.find({
      _id: { $in: chat.users }
    }).select("_id name image");

    res.json({ chat, messages, users });
  } catch {
    res.status(500).json({ message: "Error loading chat" });
  }
});

// ================= SEND MESSAGE (FINAL FIX) =================
router.post("/message", authMiddleware, async (req, res) => {
  try {
    const { chatId, text } = req.body;

    if (!chatId || !text) {
      return res.status(400).json({ message: "Missing data" });
    }

    const message = await Message.create({
      chatId,
      text,
      sender: req.user.id,
      status: "sent"
    });

    await Chat.findByIdAndUpdate(chatId, {
      updatedAt: new Date()
    });

    res.json(message);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Message error" });
  }
});

// ================= SEEN =================
router.post("/seen", authMiddleware, async (req, res) => {
  const { chatId } = req.body;

  await Message.updateMany(
    { chatId, sender: { $ne: req.user.id } },
    { status: "seen" }
  );

  res.json({ success: true });
});

// ================= UPLOAD =================
router.post("/upload", authMiddleware, upload.single("file"), async (req, res) => {
  const { chatId, type } = req.body;

  let messageData = {
    chatId,
    sender: req.user.id
  };

  if (type === "image") messageData.image = "/uploads/" + req.file.filename;
  if (type === "audio") messageData.audio = "/uploads/" + req.file.filename;

  const message = await Message.create(messageData);

  res.json(message);
});

export default router;