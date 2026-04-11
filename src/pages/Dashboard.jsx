import { useEffect, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL;

function Dashboard() {
  const [orders, setOrders] = useState([]);

  const fetchOrders = async () => {
    try {
      const res = await axios.get(
        `${API}/api/payment/my-orders`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      setOrders(res.data);

    } catch (err) {
      console.log("❌ FETCH ERROR:", err);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  return (
    <div style={{ padding: "20px" }}>
      {/* ✅ NEW HEADER */}
      <h2>📊 Dashboard</h2>
      <p>Total Orders: {orders.length}</p>

      <h3>📦 My Orders</h3>

      {orders.length === 0 && <p>No orders yet.</p>}

      {orders.map((order) => (
        <div key={order._id} style={styles.card}>
          <p><strong>Product:</strong> {order.productId?.name}</p>
          <p><strong>Buyer:</strong> {order.buyerId?.name}</p>
          <p><strong>Seller:</strong> {order.sellerId?.name}</p>
          <p><strong>Amount:</strong> KSh {order.amount}</p>

          <p>
            <strong>Status:</strong>{" "}
            <span style={getStatusStyle(order.status)}>
              {order.status}
            </span>
          </p>

          <p>
            <strong>Escrow:</strong>{" "}
            <span style={getEscrowStyle(order.escrowStatus)}>
              {order.escrowStatus}
            </span>
          </p>

          {order.dispute?.isDisputed && (
            <p style={{ color: "red" }}>
              ⚠️ Disputed: {order.dispute.reason}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

const styles = {
  card: {
    border: "1px solid #ccc",
    padding: "15px",
    marginTop: "10px"
  }
};

const getStatusStyle = (status) => {
  switch (status) {
    case "paid": return { color: "green" };
    case "released": return { color: "blue" };
    case "failed": return { color: "red" };
    case "refunded": return { color: "orange" };
    default: return {};
  }
};

const getEscrowStyle = (status) => {
  switch (status) {
    case "held": return { color: "orange" };
    case "released": return { color: "green" };
    case "disputed": return { color: "red" };
    default: return {};
  }
};

export default Dashboard;