import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  isDemoMode,
  resetDemoState,
  setDemoModeFlag,
  setDemoSignedIn,
  type User,
} from '../api/client';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  demoMode: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  enterDemo: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoMode());

  useEffect(() => {
    let active = true;

    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      setDemoModeFlag(true);
      setDemoSignedIn(true);
      setDemoMode(true);
    }

    api
      .getMe()
      .then((res) => {
        if (active) setUser(res.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password);
    setUser(res.user);
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const res = await api.register(email, password);
    setUser(res.user);
  }, []);

  const enterDemo = useCallback(async () => {
    resetDemoState();
    setDemoModeFlag(true);
    setDemoSignedIn(true);
    setDemoMode(true);
    const res = await api.getMe();
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    await api.logout();
    setDemoModeFlag(false);
    setDemoMode(false);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, demoMode, login, register, enterDemo, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
