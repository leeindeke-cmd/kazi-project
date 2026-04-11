import { useEffect, useState } from "react";
import ProductCard from "./ProductCard";

const API = import.meta.env.VITE_API_URL;

function ProductList() {
  const [products, setProducts] = useState([]);

  const fetchProducts = () => {
    fetch(`${API}/api/products`)
      .then(res => res.json())
      .then(data => setProducts(data));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  return (
    <div style={styles.grid}>
      {products.map(p => (
        <ProductCard key={p._id} product={p} refresh={fetchProducts} />
      ))}
    </div>
  );
}

const styles = {
  grid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
    gap: "15px",
    padding: "20px"
  }
};

export default ProductList;