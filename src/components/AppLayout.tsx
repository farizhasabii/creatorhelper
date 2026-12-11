import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { Film, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, demoMode, logout } = useAuth();

  return (
    <div className="app-shell">
      {demoMode && (
        <div className="demo-banner">
          <span>
            Interactive Demo Mode — Simulated in-browser data (no backend or API keys required).
          </span>
          <button
            type="button"
            className="demo-exit-link"
            onClick={() => void logout()}
          >
            Exit Demo
          </button>
        </div>
      )}
      <header className="topbar">
        <div className="topbar-left">
          <span className="brand-icon">
            <Film size={18} />
          </span>
          <span className="topbar-brand">ShortsPublisher</span>
          <nav className="topbar-nav">
            <NavLink
              to="/connections"
              className={({ isActive }) =>
                `nav-pill ${isActive ? 'nav-pill-active' : ''}`
              }
            >
              Connections
            </NavLink>
            <NavLink
              to="/compose"
              className={({ isActive }) =>
                `nav-pill ${isActive ? 'nav-pill-active' : ''}`
              }
            >
              Compose
            </NavLink>
            <NavLink
              to="/history"
              className={({ isActive }) =>
                `nav-pill ${isActive ? 'nav-pill-active' : ''}`
              }
            >
              History
            </NavLink>
            <NavLink
              to="/insights"
              className={({ isActive }) =>
                `nav-pill ${isActive ? 'nav-pill-active' : ''}`
              }
            >
              Insights
            </NavLink>
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `nav-pill ${isActive ? 'nav-pill-active' : ''}`
              }
            >
              Settings
            </NavLink>
          </nav>
        </div>

        <div className="topbar-right">
          <span className="user-email">{user?.email}</span>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void logout()}
          >
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </header>

      <main className="main-content">{children}</main>
    </div>
  );
}
