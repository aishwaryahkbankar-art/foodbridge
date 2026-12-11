import { Link, useNavigate } from "react-router-dom";
import { Leaf, Menu, LayoutDashboard, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await signOut();
    navigate("/login");
  }

  const dashboardPath =
    profile?.role === "ngo" ? "/ngo-dashboard" : "/donor-dashboard";

  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        <span className="logo-icon"><Leaf size={23} /></span>
        FoodBridge
      </Link>

      <div className="nav-links">
        <a href="/#how-it-works">How It Works</a>
        <a href="/#about">About Us</a>

        {user && profile ? (
          <>
            <Link to={dashboardPath} className="nav-button" style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <LayoutDashboard size={16} /> Dashboard
            </Link>
            <button
              onClick={handleLogout}
              className="secondary-button"
              style={{ background: "none", border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: "5px", color: "#18352a" }}
            >
              <LogOut size={16} /> Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" className="nav-button">Get Started</Link>
          </>
        )}
      </div>

      <div className="mobile-menu"><Menu size={25} /></div>
    </nav>
  );
}