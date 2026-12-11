import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, Lock, Mail, Sparkles } from 'lucide-react';
import { ApiError, isDemoMode } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const { login, register, enterDemo } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState(() =>
    isDemoMode() ? 'creator@demo.local' : ''
  );
  const [password, setPassword] = useState(() =>
    isDemoMode() ? 'demo12345678' : ''
  );
  const [error, setError] = useState<string | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === 'register';

  async function handleEnterDemo() {
    setError(null);
    setBackendOffline(false);
    setSubmitting(true);
    try {
      await enterDemo();
      navigate('/compose', { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to launch demo mode'
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBackendOffline(false);
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(email, password);
      } else {
        await login(email, password);
      }
      navigate('/connections', { replace: true });
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.status === 0 || err.status >= 500)
      ) {
        setBackendOffline(true);
        setError(
          'Backend server (http://127.0.0.1:4000) is not running. Use Demo Mode below to explore without a backend.'
        );
      } else if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setBackendOffline(true);
        setError(
          'Backend server (http://127.0.0.1:4000) is not running. Use Demo Mode below to explore without a backend.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <div className="brand-row">
          <span className="brand-icon">
            <Film size={20} />
          </span>
          <div>
            <h1 className="brand-title">ShortsPublisher</h1>
            <p className="brand-sub">Upload once. Publish everywhere.</p>
          </div>
        </div>

        <h2 className="auth-heading">
          {isRegister ? 'Create your studio account' : 'Sign in to your studio'}
        </h2>

        {error && (
          <div className="alert alert-error">
            <span>{error}</span>
          </div>
        )}

        {backendOffline && (
          <button
            type="button"
            className="btn btn-demo"
            style={{ marginBottom: 14 }}
            disabled={submitting}
            onClick={() => void handleEnterDemo()}
          >
            <Sparkles size={15} /> Open Interactive Demo Now
          </button>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <label className="field">
            <span>Email</span>
            <div className="input-wrap">
              <Mail size={16} />
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </label>

          <label className="field">
            <span>Password</span>
            <div className="input-wrap">
              <Lock size={16} />
              <input
                type="password"
                required
                minLength={isRegister ? 10 : 1}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder={isRegister ? 'At least 10 characters' : 'Your password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </label>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : isRegister
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? (
            <>
              Already have an account? <Link to="/login">Sign in</Link>
            </>
          ) : (
            <>
              New here? <Link to="/register">Create an account</Link>
            </>
          )}
        </p>

        <div className="auth-divider">
          <span>or explore without backend</span>
        </div>

        <button
          type="button"
          className="btn btn-demo"
          disabled={submitting}
          onClick={() => void handleEnterDemo()}
        >
          <Sparkles size={15} /> Try Interactive Demo (No Backend)
        </button>
      </div>
    </div>
  );
}
