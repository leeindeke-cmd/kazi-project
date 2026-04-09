function Agreement() {
  return (
    <div style={{ padding: "20px" }}>
      <h2>Buyer-Seller Agreement</h2>

      <input placeholder="Delivery Location" />
      <input placeholder="Delivery Time" />
      <input placeholder="Payment Method" />

      <button style={{ marginTop: "10px", background: "gold" }}>
        Confirm Agreement
      </button>
    </div>
  );
}

export default Agreement;