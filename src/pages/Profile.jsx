import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import ProductCard from "../components/ProductCard";
import { socket } from "../socket";

function Profile() {
  const { id } = useParams();
  const currentUser = JSON.parse(localStorage.getItem("user"));

  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);

  // ================= LOAD USER =================
  useEffect(() => {
    fetch(`http://localhost:5000/api/auth/user/${id}`)
      .then(res => res.json())
      .then(setUser);

    fetch(`http://localhost:5000/api/products/user/${id}`)
      .then(res => res.json())
      .then(setProducts);
  }, [id]);

  // ================= SOCKET =================
  useEffect(() => {
    if (currentUser?._id) {
      socket.emit("addUser", currentUser._id);
    }

    socket.on("getUsers", (data) => {
      setOnlineUsers(data.onlineUsers || []);
    });

    return () => socket.off("getUsers");
  }, []);

  // ✅ SAFE ONLINE CHECK
  const isOnline = Array.isArray(onlineUsers)
    ? onlineUsers.some(u => u.userId === id)
    : false;

  // ================= START CHAT =================
  const startChat = async () => {
    const token = localStorage.getItem("token");

    const res = await fetch("http://localhost:5000/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        sellerId: id
        // ✅ NO productId here
      })
    });

    const chat = await res.json();

    if (chat?._id) {
      window.location.href = `/chat/${chat._id}`;
    } else {
      alert("Chat failed");
    }
  };

  if (!user) return <h2 style={{ textAlign: "center" }}>Loading...</h2>;

  return (
    <div style={styles.container}>

      <div style={styles.header}>
        <img
          src={
            user.image
              ? `http://localhost:5000${user.image}`
              : "https://via.placeholder.com/120"
          }
          style={styles.avatar}
        />

        <div style={styles.info}>
          <h2>{user.name}</h2>

          <p style={{ color: isOnline ? "green" : "gray" }}>
            {isOnline ? "● Online" : "Offline"}
          </p>

          <p>{user.email}</p>

          {currentUser?._id !== id && (
            <button style={styles.chatBtn} onClick={startChat}>
              💬 Message
            </button>
          )}
        </div>
      </div>

      <h3 style={{ textAlign: "center", marginTop: "20px" }}>
        Products by {user.name}
      </h3>

      <div style={styles.grid}>
        {products.map(p => (
          <ProductCard key={p._id} product={p} />
        ))}
      </div>
    </div>
  );
}

const styles = {
  container: { padding: "20px" },
  header: {
    display: "flex",
    gap: "20px",
    alignItems: "center",
    borderBottom: "1px solid #ddd",
    paddingBottom: "20px"
  },
  avatar: {
    width: "120px",
    height: "120px",
    borderRadius: "50%",
    objectFit: "cover"
  },
  info: { display: "flex", flexDirection: "column", gap: "5px" },
  chatBtn: {
    background: "#25D366",
    color: "#fff",
    border: "none",
    padding: "10px",
    borderRadius: "8px",
    cursor: "pointer"
  },
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
    gap: "20px",
    marginTop: "20px"
  }
};

export default Profile;