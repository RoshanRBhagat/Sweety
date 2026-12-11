import { NavLink, useNavigate } from "react-router-dom";
import {
  Activity,
  LayoutDashboard,
  FileText,
  LogOut,
  HeartPulse,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <HeartPulse size={25} />
          </div>
          <div>
            <h2>Sweety</h2>
            <span>Glucose Tracker</span>
          </div>
        </div>

        <p className="nav-label">MENU</p>

        <nav className="navigation">
          <NavLink to="/dashboard">
            <LayoutDashboard size={19} />
            Dashboard
          </NavLink>

          <NavLink to="/reports">
            <FileText size={19} />
            Reports
          </NavLink>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-card">
            <div className="avatar">
              {(user?.name || "U").charAt(0).toUpperCase()}
            </div>
            <div className="user-info">
              <strong>{user?.name || "User"}</strong>
              <span>Personal account</span>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={18} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="topbar-label">YOUR HEALTH SPACE</span>
            <h3>Welcome back, {user?.name || "there"}!</h3>
          </div>
          <div className="topbar-status">
            <Activity size={17} />
            Sweety Tracker
          </div>
        </header>

        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}