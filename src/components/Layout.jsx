import { useState, useEffect } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import NotificationDropdown from "./NotificationDropdown";
import "./Layout.css";

const navItems = [
  { path: "/dashboard", icon: "📊", label: "Dashboard" },
  { path: "/products", icon: "📦", label: "Products" },
  { path: "/suppliers", icon: "🏭", label: "Suppliers" },
  { path: "/orders", icon: "🛒", label: "Orders" },
  { path: "/reports", icon: "📄", label: "Reports" },
  { path: "/analytics", icon: "📈", label: "Analytics" },
  { path: "/settings", icon: "⚙️", label: "Settings" },
];

export default function Layout() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem("darkMode");
    return saved !== null ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("darkMode", JSON.stringify(darkMode));
  }, [darkMode]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate("/login");
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <div className="layout">
      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-header">
          <div className="logo">
            <span className="logo-icon">📦</span>
            <span className="logo-text">InventoryPro</span>
          </div>
          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
          >
            ✕
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-label">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt={profile.full_name} />
              ) : (
                <span className="avatar-placeholder">
                  {profile?.full_name?.charAt(0)?.toUpperCase() || "U"}
                </span>
              )}
            </div>
            <div className="user-details">
              <span className="user-name">{profile?.full_name || "User"}</span>
              <span className="user-role">{profile?.role || "employee"}</span>
            </div>
          </div>
          <button className="sign-out-btn" onClick={handleSignOut}>
            Sign Out
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="main-container">
        <header className="header">
          <button className="menu-toggle" onClick={() => setSidebarOpen(true)}>
            ☰
          </button>

          <div className="header-search">
            <input
              type="text"
              placeholder="Search..."
              className="search-input"
            />
            <span className="search-icon">🔍</span>
          </div>

          <div className="header-actions">
            <button
              className="theme-toggle"
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {darkMode ? "☀️" : "🌙"}
            </button>

            {/* <NotificationDropdown /> */}
          </div>
        </header>

        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
