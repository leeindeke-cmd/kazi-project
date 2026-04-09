import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import { socket } from "../socket";

function Chat() {
  const { id } = useParams();
  const token = localStorage.getItem("token");
  const user = JSON.parse(localStorage.getItem("user"));

  const [messages, setMessages] = useState([]);
  const [users, setUsers] = useState([]);
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);

  const bottomRef = useRef();

  // LOAD CHAT
  useEffect(() => {
    fetch(`http://localhost:5000/api/chat/${id}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(res => res.json())
      .then(data => {
        setMessages(data.messages || []);
        setUsers(data.users || []);

        console.log("Users:", data.users);
        console.log("Receiver:", data.users?.find(u => u._id !== user._id));

        // MARK AS SEEN
        fetch("http://localhost:5000/api/chat/seen", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ chatId: id })
        });
      });
  }, [id]);

  // SOCKET
  useEffect(() => {
    socket.emit("join_chat", id);

    socket.on("receive_message", (data) => {
      if (data.chatId === id) {
        setMessages(prev => {
          if (prev.find(m => m._id === data._id)) return prev;
          return [...prev, data];
        });
      }
    });

    socket.on("typing", () => setTyping(true));
    socket.on("stop_typing", () => setTyping(false));

    return () => {
      socket.off("receive_message");
      socket.off("typing");
      socket.off("stop_typing");
    };
  }, [id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ✅ FIXED USER MATCH
 const otherUser = users.find(u => u._id !== user._id);

  // SEND MESSAGE
  const sendMessage = async () => {
    if (!text.trim()) return;

    const res = await fetch("http://localhost:5000/api/chat/message", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ chatId: id, text })
    });

    const msg = await res.json();

    const receiver = users.find(u => u._id !== user._id);

    if (!receiver) {
      console.log("❌ No receiver found");
      return;
    }

    const receiverId = receiver._id;

    socket.emit("send_message", {
      ...msg,
      receiverId
    });

    socket.emit("stop_typing", { chatId: id });

    setText("");
  };

  const handleTyping = (e) => {
    setText(e.target.value);

    socket.emit("typing", { chatId: id });

    setTimeout(() => {
      socket.emit("stop_typing", { chatId: id });
    }, 1000);
  };

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h3>{otherUser?.name || "Chat"}</h3>
      </div>

      <div style={styles.chatBox}>
        {messages.map((m, i) => {
          const isMe = m.sender === user._id;

          return (
            <div key={i} style={{
              ...styles.row,
              justifyContent: isMe ? "flex-end" : "flex-start"
            }}>
              <div style={{
                ...styles.bubble,
                background: isMe ? "#25D366" : "#fff"
              }}>
                <p>{m.text}</p>

                {/* ✅ TIME + TICKS */}
                <div style={styles.time}>
                  {new Date(m.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                  })}

                  {m.sender === user._id && (
                    <span style={{ marginLeft: "5px" }}>
                      {m.status === "seen" ? "✔✔" : "✔"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {typing && <p>Typing...</p>}

        <div ref={bottomRef}></div>
      </div>

      <div style={styles.inputBox}>
        <input
          value={text}
          onChange={handleTyping}
          placeholder="Type message..."
          style={styles.input}
        />

        <button onClick={sendMessage} style={styles.send}>
          ➤
        </button>
      </div>
    </div>
  );
}

const styles = {
  container: { display: "flex", flexDirection: "column", height: "90vh" },
  header: { padding: "10px", background: "#075E54", color: "#fff" },
  chatBox: { flex: 1, overflowY: "auto", padding: "10px", background: "#ece5dd" },
  row: { display: "flex", marginBottom: "8px" },
  bubble: { padding: "10px", borderRadius: "10px", maxWidth: "60%" },
  time: { fontSize: "10px", textAlign: "right" },
  inputBox: { display: "flex", padding: "10px", gap: "5px" },
  input: { flex: 1, padding: "10px", borderRadius: "20px" },
  send: { background: "#25D366", color: "#fff", borderRadius: "50%", padding: "10px" }
};

export default Chat;