import { useEffect, useState } from "react";
import axios from "axios";

const API = import.meta.env.VITE_API_URL; // ✅ ADDED

function AdminDisputes() {
  const [orders, setOrders] = useState([]);

  const fetchDisputes = async () => {
    try {
      const res = await axios.get(
        `${API}/api/payment/admin/disputes` // ✅ FIXED
      );

      setOrders(res.data);

    } catch (err) {
      console.log(err.response?.data);
      alert("❌ Failed: " + (err.response?.data?.message || "Server error"));
    }
  };

  useEffect(() => {
    fetchDisputes();
  }, []);

  const resolveRelease = async (id) => {
    try {
      await axios.post(
        `${API}/api/payment/admin/resolve/release/${id}` // ✅ FIXED
      );

      alert("✅ Seller paid");
      fetchDisputes();

    } catch (err) {
      console.log(err.response?.data);
      alert("❌ Failed: " + (err.response?.data?.message || "Server error"));
    }
  };

  const resolveRefund = async (id) => {
    try {
      await axios.post(
        `${API}/api/payment/admin/resolve/refund/${id}` // ✅ FIXED
      );

      alert("💸 Buyer refunded");
      fetchDisputes();

    } catch (err) {
      console.log(err.response?.data);
      alert("❌ Failed: " + (err.response?.data?.message || "Server error"));
    }
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>⚠️ Disputed Orders</h2>

      {orders.length === 0 && <p>No disputes</p>}

      {orders.map((o) => (
        <div key={o._id} style={card}>
          <p><strong>Product:</strong> {o.productId?.name}</p>
          <p><strong>Buyer:</strong> {o.buyerId?.name}</p>
          <p><strong>Seller:</strong> {o.sellerId?.name}</p>
          <p><strong>Amount:</strong> KSh {o.amount}</p>
          <p><strong>Reason:</strong> {o.dispute?.reason}</p>

          <div style={{ marginTop: "10px" }}>
            <button onClick={() => resolveRelease(o._id)} style={greenBtn}>
              ✅ Pay Seller
            </button>

            <button onClick={() => resolveRefund(o._id)} style={redBtn}>
              💸 Refund Buyer
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

const card = {
  border: "1px solid #ccc",
  padding: "15px",
  marginBottom: "15px"
};

const greenBtn = {
  background: "green",
  color: "#fff",
  padding: "10px",
  marginRight: "10px"
};

const redBtn = {
  background: "red",
  color: "#fff",
  padding: "10px"
};

export default AdminDisputes;