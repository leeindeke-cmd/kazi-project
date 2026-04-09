import jwt from "jsonwebtoken";

export default function (req, res, next) {
  try {
    const authHeader = req.header("Authorization");

    if (!authHeader) {
      return res.status(401).json({ message: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded; // { id }

    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid token" });
  }
}