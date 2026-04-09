import { Link, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { socket } from "../socket";

function Navbar({ user, setUser }) {
  const navigate = useNavigate();

  const [searchUser, setSearchUser] = useState("");
  const [results, setResults] = useState([]);

  // ================= LOGOUT =================
  const logout = () => {
    localStorage.clear();
    setUser(null);
    navigate("/");
  };

  // ================= SEARCH =================
  const searchMembers = async (q) => {
    setSearchUser(q);

    if (!q) {
      setResults([]);
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/auth/search?q=${q}`);
      const data = await res.json();
      setResults(Array.isArray(data) ? data : []);
    } catch (err) {
      console.log(err);
      setResults([]);
    }
  };

  // ================= NOTIFICATIONS POPUP =================
  useEffect(() => {
    if (user?._id) {
      socket.emit("addUser", user._id);
    }

    socket.on("receive_message", (data) => {
      if (data.sender !== user?._id) {
        alert("📩 New message received");
      }
    });

    return () => socket.off("receive_message");
  }, [user]);

  return (
    <div style={styles.nav}>
      {/* LOGO */}
      <h2
        style={{ color: "white", cursor: "pointer" }}
        onClick={() => navigate("/")}
      >
        KAZI
      </h2>

      {/* CENTER (USER + SEARCH) */}
      <div style={styles.center}>
        {user && (
          <div style={styles.userBox}>
            <img
              src={
                user.image
                  ? `http://localhost:5000${user.image}`
                  : "https://via.placeholder.com/35"
              }
              style={styles.avatar}
            />
            <h3>Welcome {user.name}</h3>
          </div>
        )}

        {/* SEARCH INPUT */}
        <input
          placeholder="Search members..."
          value={searchUser}
          onChange={(e) => searchMembers(e.target.value)}
          style={styles.search}
        />

        {/* SEARCH RESULTS */}
        {results.length > 0 && (
          <div style={styles.dropdown}>
            {results.map((u) => (
              <div
                key={u._id}
                style={styles.userItem}
                onClick={() => {
                  navigate(`/profile/${u._id}`);
                  setResults([]);
                  setSearchUser("");
                }}
              >
                <img
                  src={
                    u.image
                      ? `http://localhost:5000${u.image}`
                      : "https://via.placeholder.com/30"
                  }
                  style={styles.resultAvatar}
                />
                <div>
                  <strong>{u.name}</strong>
                  <p style={{ margin: 0, fontSize: "12px" }}>
                    {u.email}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* RIGHT NAV */}
      <div style={styles.right}>
        <Link to="/" style={styles.white}>Home</Link>

        {user && (
          <>
            <Link to="/add-product" style={styles.add}>Add Product</Link>
            <Link to="/chats" style={styles.white}>Chats</Link>

            {/* ✅ ADDED DASHBOARD BUTTON */}
            <button
              onClick={() => navigate("/dashboard")}
              style={{
                background: "#1e90ff",
                color: "#fff",
                border: "none",
                padding: "6px 10px",
                borderRadius: "5px",
                cursor: "pointer"
              }}
            >
              Dashboard
            </button>
          </>
        )}

        {user ? (
          <button style={styles.logout} onClick={logout}>
            Logout
          </button>
        ) : (
          <>
            <Link to="/login" style={styles.login}>Login</Link>
            <Link to="/register" style={styles.register}>Register</Link>
          </>
        )}
      </div>
    </div>
  );
}

// ================= STYLES =================
const styles = {
  nav: {
    display: "flex",
    justifyContent: "space-between",
    padding: "15px",
    background: "#0a2540",
    alignItems: "center"
  },

  center: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    position: "relative"
  },

  userBox: {
    display: "flex",
    gap: "10px",
    color: "white",
    alignItems: "center"
  },

  avatar: {
    width: "35px",
    height: "35px",
    borderRadius: "50%"
  },

  search: {
    padding: "6px",
    width: "220px",
    marginTop: "5px",
    borderRadius: "6px",
    border: "none"
  },

  dropdown: {
    position: "absolute",
    top: "70px",
    width: "220px",
    background: "#fff",
    borderRadius: "8px",
    boxShadow: "0 2px 10px rgba(0,0,0,0.2)",
    zIndex: 1000
  },

  userItem: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "10px",
    borderBottom: "1px solid #eee",
    cursor: "pointer"
  },

  resultAvatar: {
    width: "35px",
    height: "35px",
    borderRadius: "50%",
    objectFit: "cover"
  },

  right: {
    display: "flex",
    gap: "10px",
    alignItems: "center"
  },

  white: { color: "white", textDecoration: "none" },

  add: {
    color: "gold",
    fontWeight: "bold",
    textDecoration: "none"
  },

  login: { color: "green", textDecoration: "none" },
  register: { color: "purple", textDecoration: "none" },

  logout: {
    background: "red",
    color: "#fff",
    border: "none",
    padding: "6px 10px",
    borderRadius: "5px",
    cursor: "pointer"
  }
};

export default Navbar;