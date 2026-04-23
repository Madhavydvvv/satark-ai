import * as BackgroundFetch from "expo-background-fetch";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";

import { analyze, syncGmail } from "@/lib/api";
import { checkPermissions, loadDeviceItems } from "@/lib/deviceLogs";
import { configureNotifications, notifyScam, requestNotificationPermission } from "@/lib/notifications";
import { appendHistory, extractAmount, loadSeenSms, saveSeenSms } from "@/lib/storage";

export const BG_TASK = "satark-bg-sms-scan";

TaskManager.defineTask(BG_TASK, async () => {
  if (Platform.OS !== "android") {
    return BackgroundFetch.BackgroundFetchResult.NoData;
  }
  return runScan();
});

async function runScan() {
    try {
      const perms = await checkPermissions();
      const seen = new Set(await loadSeenSms());
      let foundThreat = false;

      // Email auto-scan via Gmail API (server-side OAuth, no native permission needed)
      try {
        const gmail = await syncGmail();
        for (const m of gmail.messages) {
          const key = `gmail:${m.id}`;
          if (seen.has(key)) continue;
          await appendHistory({
            id: key,
            source: "EMAIL",
            sender: m.from,
            status: m.status,
            category: "EMAIL",
            amount: extractAmount(`${m.subject} ${m.snippet}`),
            scannedAt: Date.now(),
          });
          if (m.status !== "SAFE") {
            foundThreat = true;
            await notifyScam({ sender: m.from, preview: m.subject || m.snippet, status: m.status });
          }
          seen.add(key);
        }
      } catch {
        /* gmail unavailable — continue with sms/calls */
      }

      if (!perms.sms && !perms.calls) {
        await saveSeenSms(Array.from(seen));
        return foundThreat ? BackgroundFetch.BackgroundFetchResult.NewData : BackgroundFetch.BackgroundFetchResult.NoData;
      }

      const items = await loadDeviceItems(10);
      const fresh = items.filter((it) => !seen.has(it.id));
      if (fresh.length === 0) {
        await saveSeenSms(Array.from(seen));
        return foundThreat ? BackgroundFetch.BackgroundFetchResult.NewData : BackgroundFetch.BackgroundFetchResult.NoData;
      }

      for (const it of fresh) {
        try {
          const result = await analyze(it.text, it.category);
          await appendHistory({
            id: it.id,
            source: it.source,
            sender: it.title,
            status: result.status,
            category: result.category,
            amount: extractAmount(it.text),
            scannedAt: Date.now(),
          });
          if (result.status !== "SAFE") {
            foundThreat = true;
            await notifyScam({
              sender: it.title,
              preview: it.subtitle || it.text,
              status: result.status,
            });
          }
        } catch {
          /* continue */
        }
        seen.add(it.id);
      }
      await saveSeenSms(Array.from(seen));
      return foundThreat
        ? BackgroundFetch.BackgroundFetchResult.NewData
        : BackgroundFetch.BackgroundFetchResult.NoData;
    } catch {
      return BackgroundFetch.BackgroundFetchResult.Failed;
    }
}

export async function enableBackgroundScan(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  await configureNotifications();
  const granted = await requestNotificationPermission();
  if (!granted) return false;
  try {
    await BackgroundFetch.registerTaskAsync(BG_TASK, {
      minimumInterval: 60 * 15,
      stopOnTerminate: false,
      startOnBoot: true,
    });
    return true;
  } catch {
    return false;
  }
}

export async function disableBackgroundScan(): Promise<void> {
  if (Platform.OS !== "android") return;
  try {
    await BackgroundFetch.unregisterTaskAsync(BG_TASK);
  } catch {
    /* noop */
  }
}

export async function isBackgroundScanRegistered(): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  try {
    return await TaskManager.isTaskRegisteredAsync(BG_TASK);
  } catch {
    return false;
  }
}
