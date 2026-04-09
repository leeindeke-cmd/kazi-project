import express from "express";
import Product from "../models/Product.js";
import authMiddleware from "../middleware/auth.js";
import multer from "multer";
import path from "path";

const router = express.Router();

// ================= MULTER =================
const storage = multer.diskStorage({
  destination: "uploads/",
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

// ================= CREATE =================
router.post("/", authMiddleware, upload.single("image"), async (req, res) => {
  try {
    const product = await Product.create({
      ...req.body,
      image: req.file ? "/uploads/" + req.file.filename : "",
      user: req.user.id
    });

    res.json(product);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Error creating product" });
  }
});

// ================= GET ALL =================
router.get("/", async (req, res) => {
  const products = await Product.find().populate("user", "name image");
  res.json(products);
});

// ================= GET ONE =================
router.get("/:id", async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate("user", "name image");

  if (!product) return res.status(404).json({ message: "Not found" });

  res.json(product);
});

// ================= DELETE =================
router.delete("/:id", authMiddleware, async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) return res.status(404).json({ message: "Not found" });

  if (product.user.toString() !== req.user.id) {
    return res.status(403).json({ message: "Not allowed" });
  }

  await product.deleteOne();
  res.json({ message: "Deleted" });
});

// ================= UPDATE =================
router.put("/:id", authMiddleware, async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (product.user.toString() !== req.user.id) {
    return res.status(403).json({ message: "Not allowed" });
  }

  const updated = await Product.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true }
  );

  res.json(updated);
});

export default router;