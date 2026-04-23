import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import {
  authMe,
  loginVerify,
  logout as apiLogout,
  setLinkedEmail as apiSetLinkedEmail,
  type AuthUser,
} from "@/lib/api";

const TOKEN_KEY = "satark.authToken.v1";

type Ctx = {
  ready: boolean;
  user: AuthUser | null;
  token: string | null;
  signIn: (phone: string, code: string) => Promise<AuthUser>;
  signOut: () => Promise<void>;
  setEmail: (email: string | null) => Promise<AuthUser>;
};

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(TOKEN_KEY);
        if (stored) {
          try {
            const me = await authMe(stored);
            setToken(stored);
            setUser(me);
          } catch {
            await AsyncStorage.removeItem(TOKEN_KEY);
          }
        }
      } catch {
        /* noop */
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const signIn = useCallback(async (phone: string, code: string) => {
    const { token: t, user: u } = await loginVerify(phone, code);
    await AsyncStorage.setItem(TOKEN_KEY, t);
    setToken(t);
    setUser(u);
    return u;
  }, []);

  const signOut = useCallback(async () => {
    if (token) {
      try { await apiLogout(token); } catch { /* ignore */ }
    }
    await AsyncStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  }, [token]);

  const setEmail = useCallback(async (email: string | null) => {
    if (!token) throw new Error("Not signed in");
    const u = await apiSetLinkedEmail(token, email);
    setUser(u);
    return u;
  }, [token]);

  const value = useMemo<Ctx>(() => ({ ready, user, token, signIn, signOut, setEmail }), [ready, user, token, signIn, signOut, setEmail]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
