import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

let configured = false;

export async function configureNotifications(): Promise<void> {
  if (configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("scam-alerts", {
        name: "Scam Alerts",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#dc2626",
      });
    } catch {
      /* noop */
    }
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const settings = await Notifications.getPermissionsAsync();
    if (settings.granted) return true;
    const next = await Notifications.requestPermissionsAsync();
    return next.granted;
  } catch {
    return false;
  }
}

export async function notifyScam(args: {
  sender: string;
  preview: string;
  status: "SUSPICIOUS" | "SCAM";
}): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: args.status === "SCAM" ? `🚨 Scam detected · ${args.sender}` : `⚠️ Suspicious · ${args.sender}`,
        body: args.preview.slice(0, 140),
        data: { sender: args.sender },
        sound: true,
      },
      trigger: Platform.OS === "android" ? { channelId: "scam-alerts" } as any : null,
    });
  } catch {
    /* noop */
  }
}
