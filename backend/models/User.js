import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  image: String // ✅ PROFILE IMAGE
});

export default mongoose.model("User", userSchema);