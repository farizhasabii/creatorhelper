import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  CalendarCheck2,
  CheckCheck,
  Clock,
  Film,
  Link2,
  LogOut,
  PlusSquare,
  Settings,
} from 'lucide-react';
import { api, type AppNotification } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, demoMode, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const announcedIdsRef = useRef<Set<string>>(new Set());

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.listNotifications();
      setUnreadCount(res.unreadCount);
      setNotifications(res.notifications);

      // Show native browser/phone notification for newly arrived unread H-1 / H-0 alerts
      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        for (const item of res.notifications) {
          if (!item.readAt && !announcedIdsRef.current.has(item.id)) {
            announcedIdsRef.current.add(item.id);
            try {
              new Notification(item.title, {
                body: item.body,
                icon: '/icon-192.png',
                tag: item.id,
              });
            } catch {
              // Some mobile browsers require ServiceWorkerRegistration.showNotification
            }
          }
        }
      }
    } catch {
      // ignore transient network errors
    }
  }, []);

  useEffect(() => {
    void loadNotifications();
    const timer = setInterval(() => {
      void loadNotifications();
    }, 60_000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  async function handleReadAll() {
    await api.markAllNotificationsRead().catch(() => undefined);
    setUnreadCount(0);
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
    );
  }

  async function handleNotificationClick(item: AppNotification) {
    if (!item.readAt) {
      await api.markNotificationRead(item.id).catch(() => undefined);
      setUnreadCount((c) => Math.max(0, c - 1));
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === item.id ? { ...n, readAt: new Date().toISOString() } : n
        )
      );
    }
    setShowNotifMenu(false);
    navigate('/planner');
  }

  return (
    <div className="app-shell">
      {demoMode && (
        <div className="demo-banner">
          <span>
            Interactive Demo Mode — Simulated in-browser data (no backend required).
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
              to="/planner"
              className={({ isActive }) =>
                `nav-pill ${isActive ? 'nav-pill-active' : ''}`
              }
            >
              Planner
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
              to="/connections"
              className={({ isActive }) =>
                `nav-pill ${isActive ? 'nav-pill-active' : ''}`
              }
            >
              Connections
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
          <div className="notif-wrap">
            <button
              type="button"
              className="btn btn-ghost notif-bell-btn"
              onClick={() => {
                setShowNotifMenu((prev) => !prev);
                void loadNotifications();
              }}
              title="H-1 and H-0 Content Reminders"
            >
              <Bell size={16} />
              {unreadCount > 0 && (
                <span className="notif-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
              )}
            </button>

            {showNotifMenu && (
              <div className="notif-dropdown">
                <div className="notif-head">
                  <strong>Reminders (H-1 & H-0)</strong>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      className="icon-btn small"
                      onClick={() => void handleReadAll()}
                    >
                      <CheckCheck size={14} /> Read all
                    </button>
                  )}
                </div>

                {notifications.length === 0 ? (
                  <div className="notif-empty muted small">
                    No reminders yet. Add content in Planner to get H-1 and H-0 alerts.
                  </div>
                ) : (
                  <div className="notif-list">
                    {notifications.slice(0, 10).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`notif-item ${!item.readAt ? 'notif-item-unread' : ''}`}
                        onClick={() => void handleNotificationClick(item)}
                      >
                        <div className="notif-item-title">{item.title}</div>
                        <div className="muted small">{item.body}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <span className="user-email">{user?.email}</span>
          <button
            type="button"
            className="btn btn-ghost signout-btn"
            onClick={() => void logout()}
          >
            <LogOut size={15} /> <span className="signout-label">Sign out</span>
          </button>
        </div>
      </header>

      <main className="main-content">{children}</main>

      <nav className="mobile-bottom-nav" aria-label="Mobile Navigation">
        <NavLink
          to="/planner"
          className={({ isActive }) =>
            `mobile-nav-item ${isActive ? 'mobile-nav-active' : ''}`
          }
        >
          <CalendarCheck2 size={19} />
          <span>Planner</span>
        </NavLink>
        <NavLink
          to="/compose"
          className={({ isActive }) =>
            `mobile-nav-item ${isActive ? 'mobile-nav-active' : ''}`
          }
        >
          <PlusSquare size={19} />
          <span>Compose</span>
        </NavLink>
        <NavLink
          to="/history"
          className={({ isActive }) =>
            `mobile-nav-item ${isActive ? 'mobile-nav-active' : ''}`
          }
        >
          <Clock size={19} />
          <span>Queue</span>
        </NavLink>
        <NavLink
          to="/insights"
          className={({ isActive }) =>
            `mobile-nav-item ${isActive ? 'mobile-nav-active' : ''}`
          }
        >
          <BarChart3 size={19} />
          <span>Insights</span>
        </NavLink>
        <NavLink
          to="/connections"
          className={({ isActive }) =>
            `mobile-nav-item ${isActive ? 'mobile-nav-active' : ''}`
          }
        >
          <Link2 size={19} />
          <span>Accounts</span>
        </NavLink>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `mobile-nav-item ${isActive ? 'mobile-nav-active' : ''}`
          }
        >
          <Settings size={19} />
          <span>Settings</span>
        </NavLink>
      </nav>
    </div>
  );
}
