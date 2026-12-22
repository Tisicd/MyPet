import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { API_ROUTES, ApiError, apiRequest, type Token, type User } from "@/src/lib/api";
import { clearSession, loadSession, saveSession, type Session } from "@/src/lib/session";

interface RegisterInput {
  email: string;
  password: string;
  full_name: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterInput) => Promise<void>;
  logout: () => Promise<void>;
  authFetch: <T>(path: string, opts?: { method?: string; body?: unknown }) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const stored = await loadSession();
      if (stored) {
        try {
          const user = await apiRequest<User>(API_ROUTES.auth.me, { token: stored.token });
          const fresh = { token: stored.token, user };
          setSession(fresh);
          await saveSession(fresh);
        } catch (error) {
          if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
            await clearSession();
          } else {
            setSession(stored);
          }
        }
      }
      setLoading(false);
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const token = await apiRequest<Token>(API_ROUTES.auth.login, {
      body: { email, password },
    });
    const user = await apiRequest<User>(API_ROUTES.auth.me, { token: token.access_token });
    const fresh = { token: token.access_token, user };
    await saveSession(fresh);
    setSession(fresh);
  }, []);

  const register = useCallback(
    async (data: RegisterInput) => {
      await apiRequest<User>(API_ROUTES.auth.register, { body: data });
      await login(data.email, data.password);
    },
    [login],
  );

  const logout = useCallback(async () => {
    await clearSession();
    setSession(null);
  }, []);

  const authFetch = useCallback(
    async <T,>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> => {
      if (!session) throw new ApiError(401, "Sesión no iniciada");
      try {
        return await apiRequest<T>(path, { ...opts, token: session.token });
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          await clearSession();
          setSession(null);
        }
        throw error;
      }
    },
    [session],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      loading,
      login,
      register,
      logout,
      authFetch,
    }),
    [session, loading, login, register, logout, authFetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
}
