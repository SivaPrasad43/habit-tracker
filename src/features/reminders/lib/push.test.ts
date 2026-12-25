import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { removeDevice, saveDevice } from "../actions";
import { keepDevice, readStatus, releaseDevice, turnOff, turnOn } from "./push";

vi.mock("../actions", () => ({ saveDevice: vi.fn(), removeDevice: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const device = {
  endpoint: "https://fcm.googleapis.com/fcm/send/1",
  keys: { p256dh: "key", auth: "secret" },
};

/** A browser that supports everything, reduced to what the code uses. */
function fakeBrowser(permission: NotificationPermission) {
  const browser = {
    permission,
    answer: "granted" as NotificationPermission,
    subscription: null as object | null,
  };
  const subscription = {
    endpoint: device.endpoint,
    toJSON: () => device,
    unsubscribe: vi.fn(async () => {
      browser.subscription = null;
      return true;
    }),
  };
  const registration = {
    showNotification: vi.fn(),
    pushManager: {
      getSubscription: async () => browser.subscription,
      subscribe: vi.fn(async () => (browser.subscription = subscription)),
    },
  };
  vi.stubGlobal("PushManager", class {});
  vi.stubGlobal("Notification", {
    get permission() {
      return browser.permission;
    },
    requestPermission: async () => (browser.permission = browser.answer),
  });
  Object.defineProperty(navigator, "serviceWorker", {
    configurable: true,
    value: {
      register: vi.fn(),
      ready: Promise.resolve(registration),
      getRegistration: async () => registration,
    },
  });
  return { browser, subscription, registration };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(saveDevice).mockResolvedValue({ ok: true });
  vi.mocked(removeDevice).mockResolvedValue({ ok: true });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "serviceWorker");
  Reflect.deleteProperty(navigator, "standalone");
});

describe("readStatus", () => {
  it("knows browsers that cannot do it", async () => {
    expect(await readStatus()).toBe("unsupported");
  });

  it("asks iPhone users to install the app first", async () => {
    Object.defineProperty(navigator, "standalone", {
      configurable: true,
      value: false,
    });
    expect(await readStatus()).toBe("needs-install");
  });

  it("knows when notifications were turned down", async () => {
    fakeBrowser("denied");
    expect(await readStatus()).toBe("blocked");
  });
});

describe("turning notifications on and off", () => {
  it("registers this browser and shows what a reminder looks like", async () => {
    const { registration } = fakeBrowser("default");
    expect(await readStatus()).toBe("off");

    await turnOn();
    expect(saveDevice).toHaveBeenCalledWith(device);
    expect(registration.showNotification).toHaveBeenCalledOnce();
    expect(await readStatus()).toBe("on");

    await turnOff();
    expect(removeDevice).toHaveBeenCalledWith(device.endpoint);
    expect(await readStatus()).toBe("off");
  });

  it("is on even when the greeting does not show", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const { registration } = fakeBrowser("default");
    registration.showNotification.mockRejectedValue(new TypeError("no"));
    await turnOn();
    expect(await readStatus()).toBe("on");
  });

  it("does nothing when the answer is no", async () => {
    const { browser, registration } = fakeBrowser("default");
    browser.answer = "denied";
    await turnOn();
    expect(registration.pushManager.subscribe).not.toHaveBeenCalled();
    expect(await readStatus()).toBe("blocked");
  });

  it("stays off when the server does not know about it", async () => {
    vi.mocked(saveDevice).mockResolvedValue({ ok: false, message: "No." });
    const { registration } = fakeBrowser("default");
    await turnOn();
    expect(toast.error).toHaveBeenCalledWith("No.");
    expect(registration.showNotification).not.toHaveBeenCalled();
    expect(await readStatus()).toBe("off");
  });

  it("explains when the browser cannot reach its push service", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { registration } = fakeBrowser("default");
    registration.pushManager.subscribe.mockRejectedValue(new Error("offline"));
    await turnOn();
    expect(toast.error).toHaveBeenCalledOnce();
    expect(await readStatus()).toBe("off");
  });

  it("stays on when the server cannot stop it", async () => {
    vi.mocked(removeDevice).mockResolvedValue({ ok: false, message: "No." });
    const { browser, subscription } = fakeBrowser("granted");
    browser.subscription = subscription;
    await turnOff();
    expect(await readStatus()).toBe("on");
  });
});

describe("the session", () => {
  it("renews this browser on a visit and releases it when signing out", async () => {
    const { browser, subscription } = fakeBrowser("granted");
    browser.subscription = subscription;

    await keepDevice();
    expect(saveDevice).toHaveBeenCalledWith(device);

    await releaseDevice();
    expect(removeDevice).toHaveBeenCalledWith(device.endpoint);
    // Still subscribed, so the next sign-in here picks it up again.
    expect(subscription.unsubscribe).not.toHaveBeenCalled();
  });

  it("leaves browsers alone that never turned it on", async () => {
    await keepDevice();
    fakeBrowser("default");
    await keepDevice();
    await releaseDevice();
    expect(saveDevice).not.toHaveBeenCalled();
    expect(removeDevice).not.toHaveBeenCalled();
  });
});
