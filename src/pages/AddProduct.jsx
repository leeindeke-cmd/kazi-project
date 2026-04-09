// src/pages/AddProduct.jsx
import { useState } from "react";

const categories = [
  "Electronics",
  "Phones",
  "Computers",
  "Home Appliances",
  "Fashion",
  "Vehicles",
  "Agriculture",
  "Machinery"
];

function AddProduct() {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [contact, setContact] = useState("");
  const [image, setImage] = useState(null);

  // ✅ FINAL WORKING SUBMIT FUNCTION
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("You must login first");
        return;
      }

      const formData = new FormData();
      formData.append("name", name);
      formData.append("price", price);
      formData.append("description", description);
      formData.append("category", category);
      formData.append("contact", contact);

      if (image) formData.append("image", image);

      const res = await fetch("http://localhost:5000/api/products", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const data = await res.json();

      if (res.ok) {
        alert("✅ Product added!");
        window.location.href = "/";
      } else {
        alert(data.message);
      }

    } catch (err) {
      console.log(err);
      alert("Server error");
    }
  };

  return (
    <div style={styles.container}>
      <form onSubmit={handleSubmit} style={styles.form}>
        <h2>Add Product</h2>

        <input placeholder="Name" onChange={(e) => setName(e.target.value)} required />
        <textarea placeholder="Description" onChange={(e) => setDescription(e.target.value)} required />
        <input type="number" placeholder="Price" onChange={(e) => setPrice(e.target.value)} required />

        <select onChange={(e) => setCategory(e.target.value)} required>
          <option value="">Select Category</option>
          {categories.map(c => <option key={c}>{c}</option>)}
        </select>

        <input placeholder="Contact" onChange={(e) => setContact(e.target.value)} required />

        <input type="file" onChange={(e) => setImage(e.target.files[0])} required />

        <button type="submit" style={styles.button}>
          🚀 Upload Product
        </button>
      </form>
    </div>
  );
}

const styles = {
  container: { display: "flex", justifyContent: "center", marginTop: "40px" },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    width: "350px",
    padding: "20px",
    background: "#fff",
    borderRadius: "10px"
  },
  button: {
    background: "gold",
    padding: "10px",
    border: "none",
    borderRadius: "5px",
    fontWeight: "bold",
    cursor: "pointer"
  }
};

export default AddProduct;