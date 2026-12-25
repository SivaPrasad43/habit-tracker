"use client";

import { useState } from "react";

import { saveDevice } from "./actions";

export function DeviceButton() {
  const [status, setStatus] = useState("");

  async function turnOn() {
    if ((await Notification.requestPermission()) !== "granted") {
      setStatus("Not allowed.");
      return;
    }
    await navigator.serviceWorker.register("/sw.js", {
      updateViaCache: "none",
    });
    const { pushManager } = await navigator.serviceWorker.ready;
    const subscription = await pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
    });
    await saveDevice(subscription.toJSON() as Parameters<typeof saveDevice>[0]);
    setStatus("On.");
  }

  return (
    <p>
      <button
        onClick={() => turnOn().catch((error) => setStatus(String(error)))}
      >
        Turn on notifications here
      </button>{" "}
      <span role="status">{status}</span>
    </p>
  );
}
