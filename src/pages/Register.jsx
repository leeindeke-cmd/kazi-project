// src/pages/Register.jsx
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const API = import.meta.env.VITE_API_URL;

function Register() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });

  const [image, setImage] = useState(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const formData = new FormData();

      // ✅ Append text fields
      Object.keys(form).forEach(key => {
        formData.append(key, form[key]);
      });

      // ✅ Append image
      if (image) {
        formData.append("image", image);
      }

      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        body: formData
      });

      const data = await res.json();
      console.log("REGISTER RESPONSE:", data);

      if (res.ok) {
        alert("✅ Registration successful!");
        navigate("/login");
      } else {
        alert(data.message || "Registration failed");
      }

    } catch (err) {
      console.log("REGISTER ERROR:", err);
      alert("❌ Cannot connect to server.");
    }
  };

  return (
    <form onSubmit={handleSubmit} style={styles.form}>
      <h2>Register</h2>

      <input name="name" placeholder="Name" onChange={handleChange} required />
      <input name="email" placeholder="Email" onChange={handleChange} required />
      <input name="password" type="password" placeholder="Password" onChange={handleChange} required />

      {/* ✅ PROFILE IMAGE */}
      <input type="file" onChange={(e) => setImage(e.target.files[0])} />

      <button style={styles.button}>Register</button>
    </form>
  );
}

const styles = {
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    width: "300px",
    margin: "50px auto"
  },
  button: {
    background: "purple",
    color: "#fff",
    padding: "10px",
    border: "none",
    cursor: "pointer"
  }
};

export default Register;