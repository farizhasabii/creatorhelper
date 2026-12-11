import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './pages/AuthPage';
import { ComposePage } from './pages/ComposePage';
import { ConnectionsPage } from './pages/ConnectionsPage';
import { HistoryPage } from './pages/HistoryPage';
import { InsightsPage } from './pages/InsightsPage';
import { PlannerPage } from './pages/PlannerPage';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="auth-shell">
        <div className="muted">Loading studio...</div>
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to="/connections" replace /> : <AuthPage mode="login" />}
      />
      <Route
        path="/register"
        element={
          user ? <Navigate to="/connections" replace /> : <AuthPage mode="register" />
        }
      />
      <Route
        path="/connections"
        element={user ? <ConnectionsPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/planner"
        element={user ? <PlannerPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/compose"
        element={user ? <ComposePage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/history"
        element={user ? <HistoryPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/insights"
        element={user ? <InsightsPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="/settings"
        element={user ? <SettingsPage /> : <Navigate to="/login" replace />}
      />
      <Route
        path="*"
        element={<Navigate to={user ? '/connections' : '/login'} replace />}
      />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
