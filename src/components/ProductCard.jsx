import { useState } from "react";
import { useNavigate } from "react-router-dom";

function ProductCard({ product, refresh }) {
  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({
    name: product.name,
    price: product.price,
    description: product.description,
    category: product.category,
    contact: product.contact
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // DELETE
  const deleteProduct = async () => {
    const res = await fetch(`http://localhost:5000/api/products/${product._id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` }
    });

    if (res.ok && refresh) refresh();
  };

  // UPDATE
  const updateProduct = async () => {
    const res = await fetch(`http://localhost:5000/api/products/${product._id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(form)
    });

    if (res.ok) {
      setEditing(false);
      if (refresh) refresh();
    }
  };

  // BUY
  const goToBuy = () => {
    navigate(`/buy/${product._id}`);
  };

  // CHAT
  const startChat = async () => {
    const res = await fetch("http://localhost:5000/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        productId: product._id,
        sellerId: product.user
      })
    });

    const chat = await res.json();

    if (chat?._id) {
      navigate(`/chat/${chat._id}`);
    } else {
      alert("Chat failed");
    }
  };

  return (
    <div style={styles.card}>
      
      {/* IMAGE */}
      {product.image && (
        <img
          src={`http://localhost:5000${product.image}`}
          style={styles.image}
        />
      )}

      {/* CONTENT */}
      {editing ? (
        <>
          <input name="name" value={form.name} onChange={handleChange} />
          <input name="price" value={form.price} onChange={handleChange} />
          <textarea name="description" value={form.description} onChange={handleChange} />
          <input name="category" value={form.category} onChange={handleChange} />
          <input name="contact" value={form.contact} onChange={handleChange} />

          <button style={styles.saveBtn} onClick={updateProduct}>
            Save
          </button>
        </>
      ) : (
        <div style={styles.content}>
          <h3>{product.name}</h3>
          <p style={styles.desc}>{product.description}</p>
          <h4 style={styles.price}>KSh {product.price}</h4>
        </div>
      )}

      {/* ACTIONS */}
      <div style={styles.actions}>
        <button style={styles.editBtn} onClick={() => setEditing(!editing)}>
          Edit
        </button>

        <button style={styles.deleteBtn} onClick={deleteProduct}>
          Delete
        </button>

        <button style={styles.buyBtn} onClick={goToBuy}>
          🛒 Buy
        </button>

        <button style={styles.chatBtn} onClick={startChat}>
          💬 Chat
        </button>
      </div>
    </div>
  );
}

const styles = {
  card: {
    height: "100%", // ✅ CRITICAL FIX (grid alignment)
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    background: "#fff",
    padding: "15px",
    borderRadius: "10px",
    gap: "10px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.1)"
  },

  image: {
    width: "100%",
    height: "180px",
    objectFit: "cover",
    borderRadius: "8px"
  },

  content: {
    flex: 1 // ✅ pushes buttons down evenly
  },

  desc: {
    fontSize: "13px",
    color: "gray"
  },

  price: {
    color: "#0a2540",
    fontWeight: "bold"
  },

  actions: {
    display: "flex",
    gap: "5px"
  },

  editBtn: { background: "blue", color: "#fff", flex: 1 },
  deleteBtn: { background: "red", color: "#fff", flex: 1 },
  saveBtn: { background: "green", color: "#fff" },
  buyBtn: { background: "gold", flex: 1 },
  chatBtn: { background: "green", color: "#fff", flex: 1 }
};

export default ProductCard;