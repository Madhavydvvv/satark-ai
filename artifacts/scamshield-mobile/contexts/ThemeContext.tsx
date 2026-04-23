import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";

export type ThemePref = "system" | "light" | "dark";
export type Scheme = "light" | "dark";

const KEY = "satark.themePref.v1";

type Ctx = {
  pref: ThemePref;
  scheme: Scheme;
  setPref: (p: ThemePref) => Promise<void>;
};

const ThemeCtx = createContext<Ctx | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const sys = useColorScheme();
  const [pref, setPrefState] = useState<ThemePref>("system");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const v = await AsyncStorage.getItem(KEY);
        if (v === "light" || v === "dark" || v === "system") setPrefState(v);
      } catch {
        /* noop */
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  const value = useMemo<Ctx>(() => {
    const scheme: Scheme = pref === "system" ? (sys === "dark" ? "dark" : "light") : pref;
    return {
      pref,
      scheme,
      setPref: async (p) => {
        setPrefState(p);
        try {
          await AsyncStorage.setItem(KEY, p);
        } catch {
          /* noop */
        }
      },
    };
  }, [pref, sys]);

  if (!hydrated) return null;
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export function useThemePref() {
  const ctx = useContext(ThemeCtx);
  if (!ctx) throw new Error("useThemePref must be used inside ThemeProvider");
  return ctx;
}

export function useScheme(): Scheme {
  const ctx = useContext(ThemeCtx);
  return ctx?.scheme ?? "light";
}
