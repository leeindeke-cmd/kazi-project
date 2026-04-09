import { useEffect, useState, useRef } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";

function ProductDetails() {
  const { id } = useParams();

  const [product, setProduct] = useState(null);
  const [phone, setPhone] = useState("");

  // 🔥 PAYMENT STATES
  const [status, setStatus] = useState("");
  const [orderId, setOrderId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  // ✅ INTERVAL REF
  const intervalRef = useRef(null);

  // ================= LOAD PRODUCT =================
  useEffect(() => {
    fetch(`${API}/api/products`)
      .then(res => res.json())
      .then(data => {
        const found = data.find(p => p._id === id);
        setProduct(found);
      })
      .catch(err => {
        console.log("❌ PRODUCT LOAD ERROR:", err);
      });
  }, [id]);

  // ================= CHECK STATUS =================
  const checkStatus = async (id) => {
    try {
      if (!id) {
        console.log("❌ orderId missing, skipping...");
        return;
      }

      const res = await axios.get(
        `${API}/api/payment/status/${id}`
      );

      console.log("🔄 STATUS:", res.data);

      if (res.data.status === "paid") {
        setStatus("success");
        alert("✅ Payment Successful!");

        clearInterval(intervalRef.current);
      }

      if (res.data.status === "failed") {
        setStatus("failed");
        alert("❌ Payment Failed");

        clearInterval(intervalRef.current);
      }

    } catch (err) {
      console.error("Status error:", err);
    }
  };

  // ================= BUY =================
  const handleBuy = async () => {
    try {
      const token = localStorage.getItem("token");

      if (!token) {
        alert("Please login first");
        return;
      }

      if (!phone) {
        alert("Enter phone number");
        return;
      }

      setStatus("processing");
      setErrorMsg("");

      const res = await axios.post(
        `${API}/api/payment/stk`,
        {
          phone,
          amount: 1,
          productId: product._id,
          sellerId: product.user?._id || product.user
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      console.log("📦 STK RESPONSE (FRONTEND):", res.data);

      // 🔥 SAFE ORDER ID HANDLING
      if (res.data && res.data.orderId) {
        const newOrderId = res.data.orderId;

        setOrderId(newOrderId);

        console.log("🆔 ORDER ID SET:", newOrderId);

        alert("📲 STK sent. Check phone & enter PIN");

        // ✅ START POLLING WITH CORRECT ID
        intervalRef.current = setInterval(() => {
          checkStatus(newOrderId);
        }, 3000);

      } else {
        console.log("❌ NO ORDER ID RETURNED");
        setStatus("failed");
      }

    } catch (err) {
      console.log("❌ ERROR:", err);

      const msg =
        err?.response?.data?.error?.errorMessage ||
        err?.response?.data?.error ||
        err?.response?.data?.message ||
        "Payment failed";

      setErrorMsg(msg);
      setStatus("failed");
    }
  };

  // ✅ CLEANUP
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  if (!product) return <h2>Loading...</h2>;

  return (
    <div style={styles.container}>
      <img
        src={`${API}${product.image}`}
        style={styles.image}
        alt="product"
      />

      <div>
        <h2>{product.name}</h2>
        <h3>KSh {product.price}</h3>
        <p>{product.description}</p>

        <p><strong>Seller:</strong> {product.user?.name}</p>
        <p><strong>Contact:</strong> {product.contact}</p>

        <input
          placeholder="Enter phone (2547XXXXXXXX)"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          style={styles.input}
        />

        <button style={styles.buy} onClick={handleBuy}>
          🛒 Buy Now
        </button>

        {status === "processing" && (
          <p>⏳ Waiting for payment confirmation...</p>
        )}

        {/* ✅ SUCCESS BLOCK */}
        {status === "success" && (
          <>
            <p style={{ color: "green" }}>
              ✅ Payment successful!
            </p>

            {orderId && (
              <>
                <button
                  onClick={async () => {
                    try {
                      await axios.post(
                        `${API}/api/payment/release/${orderId}`,
                        {},
                        {
                          headers: {
                            Authorization: `Bearer ${localStorage.getItem("token")}`
                          }
                        }
                      );

                      alert("✅ Seller has been paid!");
                      setStatus("released");

                    } catch (err) {
                      alert("❌ Release failed");
                    }
                  }}
                  style={{
                    background: "green",
                    color: "#fff",
                    padding: "12px",
                    marginTop: "10px"
                  }}
                >
                  ✅ Confirm Delivery
                </button>

                <button
                  onClick={async () => {
                    const reason = prompt("Enter dispute reason:");
                    if (!reason) return;

                    await axios.post(
                      `${API}/api/payment/dispute/${orderId}`,
                      { reason },
                      {
                        headers: {
                          Authorization: `Bearer ${localStorage.getItem("token")}`
                        }
                      }
                    );

                    alert("⚠️ Dispute opened. Admin will review.");
                  }}
                  style={{
                    background: "red",
                    color: "#fff",
                    padding: "12px",
                    marginTop: "10px"
                  }}
                >
                  ⚠️ Report Problem
                </button>
              </>
            )}
          </>
        )}

        {status === "released" && (
          <p style={{ color: "blue", marginTop: "10px" }}>
            💰 Payment already released to seller
          </p>
        )}

        {status === "failed" && (
          <p style={{ color: "red" }}>
            ❌ Payment failed
          </p>
        )}

        {errorMsg && (
          <p style={{ color: "red", marginTop: "10px" }}>
            ⚠️ {errorMsg}
          </p>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    display: "flex",
    gap: "20px",
    padding: "20px"
  },
  image: {
    width: "400px",
    height: "300px",
    objectFit: "cover"
  },
  input: {
    padding: "10px",
    marginTop: "10px",
    display: "block"
  },
  buy: {
    background: "gold",
    padding: "12px",
    border: "none",
    marginTop: "10px",
    cursor: "pointer"
  }
};

export default ProductDetails;