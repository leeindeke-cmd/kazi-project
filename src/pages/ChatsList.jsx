import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { socket } from "../socket";

function ChatsList() {
  const [chats, setChats] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [lastSeen, setLastSeen] = useState({});

  const token = localStorage.getItem("token");
  const navigate = useNavigate();

  const formatLastSeen = (time) => {
    if (!time) return "";
    const diff = (Date.now() - new Date(time)) / 1000;
    if (diff < 60) return "Last seen just now";
    if (diff < 3600) return `Last seen ${Math.floor(diff / 60)} min ago`;
    if (diff < 86400) return `Last seen ${Math.floor(diff / 3600)} hrs ago`;
    return new Date(time).toLocaleDateString();
  };

  // Fetch chats
  useEffect(() => {
    fetch("http://localhost:5000/api/chat", {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => setChats(Array.isArray(data) ? data : []));
  }, []);

  // Socket online users
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user?._id) socket.emit("addUser", user._id);

    socket.on("getUsers", (data) => {
      setOnlineUsers(data.onlineUsers || []);
      setLastSeen(data.lastSeen || {});
    });

    return () => socket.off("getUsers");
  }, []);

  const isOnline = (userId) => onlineUsers.some(u => u.userId === userId);

  return (
    <div style={styles.container}>
      <h2 style={styles.title}>💬 Chats</h2>
      <div style={{ textAlign: "center", margin: "10px" }}>
         <button onClick={() => navigate("/search")}>
           ➕ Start New Chat
         </button>
      </div>

      {chats.map(chat => {
        const otherUser = chat.otherUser;

        return (
          <div
            key={chat._id}
            onClick={() => navigate(`/chat/${chat._id}`)}
            style={styles.chatItem}
          >
            <div style={{ position: "relative" }}>
              <img
                src={
                  otherUser?.image
                    ? `http://localhost:5000${otherUser.image}`
                    : "https://via.placeholder.com/50"
                }
                style={styles.avatar}
              />
              {isOnline(otherUser?._id) && <span style={styles.onlineDot}></span>}
            </div>

            <div style={{ flex: 1 }}>
              <h4>{otherUser?.name || "User"}</h4>

              {isOnline(otherUser?._id) ? (
                <span style={styles.onlineText}>🟢 Online</span>
              ) : (
                <span style={styles.lastSeen}>
                  {formatLastSeen(lastSeen[otherUser?._id])}
                </span>
              )}

              <p style={styles.preview}>
                {chat.lastMessage?.text || "Start chatting..."}
              </p>

              <small style={styles.product}>
                📦 {chat.productId || "N/A"}
              </small>
            </div>

            {chat.unreadCount > 0 && (
              <div style={styles.unread}>{chat.unreadCount}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

const styles = {
  container: { maxWidth: "600px", margin: "auto", background: "#fff", borderRadius: "10px", overflow: "hidden" },
  title: { textAlign: "center", padding: "15px", background: "#075E54", color: "#fff" },
  chatItem: { display: "flex", gap: "12px", padding: "12px", borderBottom: "1px solid #eee", cursor: "pointer", alignItems: "center" },
  avatar: { width: "50px", height: "50px", borderRadius: "50%", objectFit: "cover" },
  onlineDot: { position: "absolute", bottom: 2, right: 2, width: "12px", height: "12px", background: "#25D366", borderRadius: "50%", border: "2px solid white" },
  onlineText: { fontSize: "12px", color: "#25D366" },
  lastSeen: { fontSize: "11px", color: "gray" },
  preview: { fontSize: "13px", color: "gray" },
  product: { fontSize: "11px", color: "#888" },
  unread: { background: "#25D366", color: "#fff", borderRadius: "50%", width: "22px", height: "22px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px" }
};

export default ChatsList;