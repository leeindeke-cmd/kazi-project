import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

import authRoutes from "./routes/auth.js";
import productRoutes from "./routes/product.js";
import chatRoutes from "./routes/chat.js";
import paymentRoutes from "./routes/payment.js";

const app = express();
const server = http.createServer(app);

// ================= SOCKET.IO =================
const io = new Server(server, {
  cors: {
    origin: [
      "http://localhost:5173",
      process.env.FRONTEND_URL
    ],
    methods: ["GET", "POST"]
  }
});

// ================= MIDDLEWARE =================
const allowedOrigins = [
  "http://localhost:5173",
  process.env.FRONTEND_URL
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("CORS not allowed"));
    }
  },
  credentials: true
}));

app.use(express.json());
app.use("/uploads", express.static("uploads"));

// ================= LOGGER =================
app.use((req, res, next) => {
  console.log("➡️", req.method, req.url);
  next();
});

// ================= ROUTES =================
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/payment", paymentRoutes);

// ================= DATABASE =================
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.log("❌ DB ERROR:", err));

// ================= SOCKET =================
let onlineUsers = [];
let lastSeen = {};

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join_chat", (chatId) => {
    socket.join(chatId);
  });

  socket.on("addUser", (userId) => {
    if (!onlineUsers.find((u) => u.userId === userId)) {
      onlineUsers.push({ userId, socketId: socket.id });
    }

    io.emit("getUsers", { onlineUsers, lastSeen });
  });

  socket.on("send_message", (data) => {
    io.to(data.chatId).emit("receive_message", data);

    const receiver = onlineUsers.find(
      (u) => u.userId === data.receiverId
    );

    if (receiver) {
      io.to(receiver.socketId).emit("receive_message", data);
    }
  });

  socket.on("typing", ({ chatId, sender }) => {
    socket.to(chatId).emit("typing", sender);
  });

  socket.on("stop_typing", ({ chatId }) => {
    socket.to(chatId).emit("stop_typing");
  });

  socket.on("disconnect", () => {
    const user = onlineUsers.find(
      (u) => u.socketId === socket.id
    );

    if (user) {
      lastSeen[user.userId] = new Date();
    }

    onlineUsers = onlineUsers.filter(
      (u) => u.socketId !== socket.id
    );

    io.emit("getUsers", { onlineUsers, lastSeen });

    console.log("Disconnected:", socket.id);
  });
});

// ================= START SERVER =================
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log("Server running on port", PORT);
});