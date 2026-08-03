import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren
} from "react";
import { apiFetch } from "@/lib/api";
import { clearStoredToken, setStoredToken } from "@/lib/storage";
import type { User } from "@/types";

type Credentials = { email: string; password: string };
type Registration = Credentials & { username: string };
type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (input: Credentials) => Promise<void>;
  register: (input: Registration) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const restore = useCallback(async () => {
    try {
      const result = await apiFetch<{ user: User }>("/api/auth/me");
      setUser(result.user);
    } catch {
      await clearStoredToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void restore();
  }, [restore]);

  const authenticate = useCallback(async (path: string, input: Credentials | Registration) => {
    const result = await apiFetch<{ user: User; token: string }>(
      path,
      { method: "POST", body: JSON.stringify(input) },
      false
    );
    await setStoredToken(result.token);
    setUser(result.user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      login: (input) => authenticate("/api/auth/login", input),
      register: (input) => authenticate("/api/auth/register", input),
      logout: async () => {
        await clearStoredToken();
        setUser(null);
      },
      setUser
    }),
    [authenticate, loading, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
