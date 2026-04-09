import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { socket } from "./socket";

import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AddProduct from "./pages/AddProduct";
import Chat from "./pages/Chat";
import ChatsList from "./pages/ChatsList";
import SearchSeller from "./pages/SearchSeller";
import ProductDetails from "./pages/ProductDetails";
import Profile from "./pages/Profile";
import AdminDisputes from "./pages/AdminDisputes";
import Dashboard from "./pages/Dashboard";

import Navbar from "./components/Navbar";

function App() {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("user")));

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser && storedUser !== "undefined") {
      try { setUser(JSON.parse(storedUser)); } 
      catch { localStorage.removeItem("user"); }
    }
  }, []);

  useEffect(() => {
    socket.on("notification", (data) => {
      alert(`💬 New message: ${data.text}`);
    });
    return () => socket.off("notification");
  }, []);

  return (
    <Router>
      <Navbar user={user} setUser={setUser} />
      <Routes>
        <Route path="/" element={<Home user={user} />} />
        <Route path="/login" element={user ? <Navigate to="/" /> : <Login setUser={setUser} />} />
        <Route path="/register" element={<Register />} />
        <Route path="/add-product" element={user ? <AddProduct user={user} /> : <Navigate to="/login" />} />
        <Route path="/chat/:id" element={user ? <Chat user={user} /> : <Navigate to="/login" />} />
        <Route path="/chats" element={user ? <ChatsList user={user} /> : <Navigate to="/login" />} />
        <Route path="/search" element={user ? <SearchSeller user={user} /> : <Navigate to="/login" />} />
        <Route path="/buy/:id" element={<ProductDetails />} />
        <Route path="/profile/:id" element={<Profile />} />
        <Route path="/admin/disputes" element={<AdminDisputes />} />
        <Route path="/dashboard" element={<Dashboard />} />
      </Routes>
    </Router>
  );
}

export default App;