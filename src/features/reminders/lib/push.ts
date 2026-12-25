import { toast } from "sonner";

import { runAction } from "@/lib/run-action";

import { removeDevice, saveDevice } from "../actions";
import type { Device } from "../schema";

/** Whether this browser shows notifications, or why it cannot. */
export type NotificationStatus =
  | "unsupported"
  /** iPhones and iPads only allow it for apps on the Home Screen. */
  | "needs-install"
  /** Turned down before. Browsers do not let a page ask again. */
  | "blocked"
  | "off"
  | "on";

export async function readStatus(): Promise<NotificationStatus> {
  if (!isSupported()) {
    // Only Safari on iPhone and iPad has this property. In a tab it is false.
    const { standalone } = navigator as Navigator & { standalone?: boolean };
    return standalone === false ? "needs-install" : "unsupported";
  }
  if (Notification.permission === "denied") return "blocked";
  return (await getSubscription()) ? "on" : "off";
}

function isSupported() {
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

async function getSubscription() {
  if (!isSupported() || Notification.permission !== "granted") return null;
  const registration = await navigator.serviceWorker.getRegistration();
  return (await registration?.pushManager.getSubscription()) ?? null;
}

const toDevice = (subscription: PushSubscription) =>
  subscription.toJSON() as Device;

/** Has to run right after a tap, because browsers only ask for permission then. */
export async function turnOn(): Promise<void> {
  if ((await Notification.requestPermission()) !== "granted") return;

  let subscription: PushSubscription;
  try {
    await navigator.serviceWorker.register("/sw.js", {
      updateViaCache: "none",
    });
    const { pushManager } = await navigator.serviceWorker.ready;
    subscription = await pushManager.subscribe({
      userVisibleOnly: true,
      // Checked in lib/env.ts, which cannot be used here because it is for the server.
      applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    });
  } catch (error) {
    console.error("Could not subscribe to push messages", error);
    toast.error("This browser could not set up notifications.");
    return;
  }

  if (await runAction(() => saveDevice(toDevice(subscription)))) {
    // Only a greeting. Notifications are on, whether or not it shows up.
    await sayHello().catch((error) => console.warn("No greeting", error));
  } else {
    await subscription.unsubscribe();
  }
}

/** Shows right away what a reminder looks like, and whether the system lets it through. */
async function sayHello() {
  const registration = await navigator.serviceWorker.ready;
  await registration.showNotification("Reminders are on", {
    body: "They look like this one.",
    tag: "hello",
    icon: "/icon-192.png",
    badge: "/badge-96.png",
    data: { url: "/today" },
  });
}

export async function turnOff(): Promise<void> {
  const subscription = await getSubscription();
  if (!subscription) return;
  if (await runAction(() => removeDevice(subscription.endpoint))) {
    await subscription.unsubscribe();
  }
}

/**
 * Tells the server that this browser is still there, and who uses it now. The
 * browser may have changed its address, or somebody else may have signed in.
 */
export async function keepDevice(): Promise<void> {
  const subscription = await getSubscription();
  if (subscription) await saveDevice(toDevice(subscription));
}

/** Before signing out: reminders are private, so they stop with the session. */
export async function releaseDevice(): Promise<void> {
  const subscription = await getSubscription();
  if (subscription) await removeDevice(subscription.endpoint);
}
