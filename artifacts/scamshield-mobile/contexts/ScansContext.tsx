import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { analyze, type AnalyzeResult } from "@/lib/api";

type ScanState = {
  loading: boolean;
  result?: AnalyzeResult;
  error?: string;
  scannedAt?: number;
};

type ScansContextValue = {
  scans: Record<string, ScanState>;
  lastScanAt?: number;
  scanning: boolean;
  scanItem: (id: string, text: string, category?: string) => Promise<void>;
  scanMany: (items: { id: string; text: string; category?: string }[]) => Promise<void>;
};

const ScansContext = createContext<ScansContextValue | null>(null);

export function ScansProvider({ children }: { children: React.ReactNode }) {
  const [scans, setScans] = useState<Record<string, ScanState>>({});
  const [lastScanAt, setLastScanAt] = useState<number | undefined>(undefined);
  const [scanning, setScanning] = useState(false);

  const scanItem = useCallback(async (id: string, text: string, category = "AUTO") => {
    setScans((s) => ({ ...s, [id]: { loading: true } }));
    try {
      const result = await analyze(text, category);
      setScans((s) => ({ ...s, [id]: { loading: false, result, scannedAt: Date.now() } }));
    } catch (e) {
      setScans((s) => ({
        ...s,
        [id]: { loading: false, error: e instanceof Error ? e.message : "Failed" },
      }));
    }
  }, []);

  const scanMany = useCallback(
    async (items: { id: string; text: string; category?: string }[]) => {
      setScanning(true);
      setScans((s) => {
        const next = { ...s };
        for (const it of items) next[it.id] = { loading: true };
        return next;
      });
      await Promise.all(
        items.map(async (it) => {
          try {
            const result = await analyze(it.text, it.category ?? "AUTO");
            setScans((s) => ({ ...s, [it.id]: { loading: false, result, scannedAt: Date.now() } }));
          } catch (e) {
            setScans((s) => ({
              ...s,
              [it.id]: { loading: false, error: e instanceof Error ? e.message : "Failed" },
            }));
          }
        }),
      );
      setLastScanAt(Date.now());
      setScanning(false);
    },
    [],
  );

  const value = useMemo(
    () => ({ scans, lastScanAt, scanning, scanItem, scanMany }),
    [scans, lastScanAt, scanning, scanItem, scanMany],
  );

  return <ScansContext.Provider value={value}>{children}</ScansContext.Provider>;
}

export function useScans() {
  const ctx = useContext(ScansContext);
  if (!ctx) throw new Error("useScans must be used inside ScansProvider");
  return ctx;
}
