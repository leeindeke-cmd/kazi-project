import { useEffect, useState, useRef } from "react";
import ProductCard from "../components/ProductCard";

const categories = [
  "All",
  "Electronics",
  "Phones",
  "Vehicles",
  "Fashion",
  "Computers",
  "Home Appliances",
  "Agriculture"
];

const extended = [...categories, ...categories, ...categories];

function Home() {
  const [products, setProducts] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(categories.length);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");

  const intervalRef = useRef(null);
  const touchStartX = useRef(0);

  // ================= FETCH =================
  const fetchProducts = () => {
    fetch("http://localhost:5000/api/products")
      .then(res => res.json())
      .then(data => setProducts(Array.isArray(data) ? data : []));
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  // ================= AUTO ROTATE =================
  useEffect(() => {
    startAuto();
    return stopAuto;
  }, [currentIndex]);

  const startAuto = () => {
    stopAuto();
    intervalRef.current = setInterval(moveRight, 2500);
  };

  const stopAuto = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
  };

  // ================= MOVEMENT =================
  const moveRight = () => setCurrentIndex(prev => prev + 1);
  const moveLeft = () => setCurrentIndex(prev => prev - 1);

  // ================= LOOP FIX =================
  useEffect(() => {
    if (currentIndex >= categories.length * 2) {
      setTimeout(() => setCurrentIndex(categories.length), 300);
    }
    if (currentIndex <= 0) {
      setTimeout(() => setCurrentIndex(categories.length), 300);
    }
  }, [currentIndex]);

  // ================= SWIPE =================
  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (diff > 50) moveRight();
    if (diff < -50) moveLeft();
  };

  // ================= UNIVERSAL SEARCH (FIXED) =================
const filteredProducts = products.filter(p => {
  const name = p?.name || "";
  const description = p?.description || "";
  const category = p?.category || "";

  const matchesSearch =
    name.toLowerCase().includes(search.toLowerCase()) ||
    description.toLowerCase().includes(search.toLowerCase());

  const matchesCategory =
    categoryFilter === "All" || category === categoryFilter;

  // 🔥 UNIVERSAL SEARCH OVERRIDES CATEGORY
  if (search) return matchesSearch;

  return matchesCategory;
});

  return (
    <div style={{ padding: "20px" }}>
      <h1 style={{ textAlign: "center" }}>Products</h1>

      {/* 🔍 PRODUCT SEARCH */}
      <input
        type="text"
        placeholder="Search product..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        style={styles.search}
      />

      {/* 🔥 CAROUSEL */}
      <div
        style={styles.wrapper}
        onMouseEnter={stopAuto}
        onMouseLeave={startAuto}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button onClick={moveLeft} style={styles.arrow}>◀</button>

        <div style={styles.viewport}>
          <div
            style={{
              ...styles.track,
              transform: `translateX(-${currentIndex * 140}px)`
            }}
          >
            {extended.map((cat, i) => {
              const isCenter = i === currentIndex;
              const isSelected = cat === categoryFilter;

              return (
                <div
                  key={i}
                  onClick={() => setCategoryFilter(cat)}
                  style={{
                    ...styles.item,
                    ...(isCenter ? styles.center : styles.side),
                    ...(isSelected ? styles.selected : {})
                  }}
                >
                  {cat}
                </div>
              );
            })}
          </div>
        </div>

        <button onClick={moveRight} style={styles.arrow}>▶</button>
      </div>

      <h2 style={{ textAlign: "center" }}>{categoryFilter}</h2>

      {/* PRODUCTS */}
      <div style={styles.grid}>
        {filteredProducts.map(product => (
          <ProductCard
            key={product._id}
            product={product}
            refresh={fetchProducts}
          />
        ))}
      </div>
    </div>
  );
}

const styles = {
  search: {
    display: "block",
    margin: "20px auto",
    width: "60%",
    padding: "12px",
    borderRadius: "10px",
    border: "1px solid #ccc"
  },

  wrapper: {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "10px",
    margin: "40px 0"
  },

  viewport: {
    width: "420px",
    overflow: "hidden"
  },

  track: {
    display: "flex",
    transition: "transform 0.4s ease"
  },

  item: {
    width: "120px",
    margin: "0 10px",
    padding: "10px",
    borderRadius: "20px",
    textAlign: "center",
    cursor: "pointer",
    fontWeight: "bold",
    transition: "all 0.3s ease"
  },

  center: {
    background: "#007bff",
    color: "#fff",
    transform: "scale(1.2)"
  },

  side: {
    background: "#ccc",
    opacity: 0.5,
    transform: "scale(0.85)"
  },

  // 🔥 VERY BRIGHT GOLD
  selected: {
    background: "linear-gradient(45deg, gold, #FFD700)",
    color: "#000",
    boxShadow: "0 0 35px gold, 0 0 60px #FFD700",
    transform: "scale(1.2)"
  },

  arrow: {
    padding: "8px",
    background: "#0a2540",
    color: "#fff",
    border: "none",
    borderRadius: "5px"
  },

  grid: {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
  gap: "20px",
  alignItems: "start" // ✅ FIX
}
};

export default Home;