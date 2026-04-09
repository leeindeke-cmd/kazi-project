import { useState } from "react";
import { useNavigate } from "react-router-dom";

function SearchSeller() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);

  const navigate = useNavigate();

  // ================= LIVE SEARCH =================
  const search = async (q) => {
    setQuery(q);

    if (!q) return setResults([]);

    const res = await fetch(`http://localhost:5000/api/auth/search?q=${q}`);
    const data = await res.json();

    setResults(Array.isArray(data) ? data : []);
  };

  // ================= START CHAT =================
  const startChat = async (sellerId) => {
    const token = localStorage.getItem("token");

    const res = await fetch("http://localhost:5000/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ sellerId })
    });

    const chat = await res.json();

    if (chat?._id) {
      navigate(`/chat/${chat._id}`);
    } else {
      alert("Failed to start chat");
    }
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>🔍 Search Sellers</h2>

      <input
        value={query}
        onChange={(e) => search(e.target.value)}
        placeholder="Search sellers..."
        style={styles.input}
      />

      {results.length === 0 && <p>No users found</p>}

      {results.map(user => (
        <div key={user._id} style={styles.userCard}>
          <img
            src={
              user.image
                ? `http://localhost:5000${user.image}`
                : "https://via.placeholder.com/50"
            }
            style={styles.avatar}
          />

          <div style={{ flex: 1 }}>
            <h4>{user.name}</h4>
            <p>{user.email}</p>
          </div>

          <button
            style={styles.chatBtn}
            onClick={() => startChat(user._id)}
          >
            💬 Chat
          </button>
        </div>
      ))}
    </div>
  );
}

const styles = {
  container: { maxWidth: "600px", margin: "auto", padding: "20px" },
  title: { textAlign: "center" },

  input: {
    width: "100%",
    padding: "10px",
    marginBottom: "20px",
    borderRadius: "8px",
    border: "1px solid #ccc"
  },

  userCard: {
    display: "flex",
    gap: "10px",
    padding: "10px",
    borderBottom: "1px solid #ddd",
    alignItems: "center"
  },

  avatar: {
    width: "50px",
    height: "50px",
    borderRadius: "50%"
  },

  chatBtn: {
    background: "#25D366",
    color: "#fff",
    border: "none",
    padding: "8px",
    borderRadius: "6px",
    cursor: "pointer"
  }
};

export default SearchSeller;