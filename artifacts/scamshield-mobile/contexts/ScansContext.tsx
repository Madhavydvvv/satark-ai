import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import { analyze, type AnalyzeResult } from "@/lib/api";
import { MOCK_ITEMS, type ScanItem } from "@/constants/mockData";
import { checkPermissions, loadDeviceItems, type DevicePermissions } from "@/lib/deviceLogs";

type ScanState = {
  loading: boolean;
  result?: AnalyzeResult;
  error?: string;
  scannedAt?: number;
};

type ScansContextValue = {
  items: ScanItem[];
  liveMode: boolean;
  permissions: DevicePermissions;
  refreshItems: () => Promise<void>;
  setPermissions: (p: DevicePermissions) => void;
  scans: Record<string, ScanState>;
  lastScanAt?: number;
  scanning: boolean;
  scanItem: (id: string, text: string, category?: string) => Promise<void>;
  scanMany: (items: { id: string; text: string; category?: string }[]) => Promise<void>;
  seedScan: (id: string, result: AnalyzeResult) => void;
};

const ScansContext = createContext<ScansContextValue | null>(null);

export function ScansProvider({ children }: { children: React.ReactNode }) {
  const [scans, setScans] = useState<Record<string, ScanState>>({});
  const [lastScanAt, setLastScanAt] = useState<number | undefined>(undefined);
  const [scanning, setScanning] = useState(false);
  const [items, setItems] = useState<ScanItem[]>(MOCK_ITEMS);
  const [liveMode, setLiveMode] = useState(false);
  const [permissions, setPermissionsState] = useState<DevicePermissions>({
    sms: false,
    calls: false,
  });

  const refreshItems = useCallback(async () => {
    if (Platform.OS !== "android") {
      setItems(MOCK_ITEMS);
      setLiveMode(false);
      return;
    }
    const perms = await checkPermissions();
    setPermissionsState(perms);
    if (!perms.sms && !perms.calls) {
      setItems(MOCK_ITEMS);
      setLiveMode(false);
      return;
    }
    const live = await loadDeviceItems(12);
    if (live.length === 0) {
      setItems(MOCK_ITEMS);
      setLiveMode(false);
    } else {
      setItems(live);
      setLiveMode(true);
    }
  }, []);

  useEffect(() => {
    refreshItems();
  }, [refreshItems]);

  const setPermissions = useCallback(
    (p: DevicePermissions) => {
      setPermissionsState(p);
      if (p.sms || p.calls) refreshItems();
    },
    [refreshItems],
  );

  const seedScan = useCallback((id: string, result: AnalyzeResult) => {
    setScans((s) => ({ ...s, [id]: { loading: false, result, scannedAt: Date.now() } }));
  }, []);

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
    async (toScan: { id: string; text: string; category?: string }[]) => {
      setScanning(true);
      setScans((s) => {
        const next = { ...s };
        for (const it of toScan) next[it.id] = { loading: true };
        return next;
      });
      await Promise.all(
        toScan.map(async (it) => {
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
    () => ({
      items,
      liveMode,
      permissions,
      refreshItems,
      setPermissions,
      scans,
      lastScanAt,
      scanning,
      scanItem,
      seedScan,
      scanMany,
    }),
    [items, liveMode, permissions, refreshItems, setPermissions, scans, lastScanAt, scanning, scanItem, scanMany, seedScan],
  );

  return <ScansContext.Provider value={value}>{children}</ScansContext.Provider>;
}

export function useScans() {
  const ctx = useContext(ScansContext);
  if (!ctx) throw new Error("useScans must be used inside ScansProvider");
  return ctx;
}
