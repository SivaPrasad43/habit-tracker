import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

const origin = "https://cadence.example";

/** Runs public/sw.js the way a browser does, and returns a way to send it events. */
function startWorker(openPages: string[] = []) {
  const handlers: Record<string, (event: object) => void> = {};
  const windows = openPages.map((path) => ({
    url: origin + path,
    focus: vi.fn(),
  }));
  const self = {
    addEventListener: (type: string, handler: (event: object) => void) => {
      handlers[type] = handler;
    },
    location: { origin },
    registration: { showNotification: vi.fn() },
    clients: { matchAll: async () => windows, openWindow: vi.fn() },
  };
  new Function("self", readFileSync("public/sw.js", "utf8"))(self);

  const send = async (type: string, event: object) => {
    let work: unknown;
    handlers[type]({
      ...event,
      waitUntil: (promise: unknown) => {
        work = promise;
      },
    });
    await work;
  };
  return { self, windows, send };
}

const click = () => ({
  notification: { close: vi.fn(), data: { url: "/today" } },
});

describe("the service worker", () => {
  it("shows what the sender wrote", async () => {
    const { self, send } = startWorker();
    const message = {
      title: "Read",
      body: "15 pages",
      tag: "t",
      url: "/today",
    };
    await send("push", { data: { json: () => message } });
    expect(self.registration.showNotification).toHaveBeenCalledWith(
      "Read",
      expect.objectContaining({ body: "15 pages", data: { url: "/today" } }),
    );
  });

  it("goes back to Today when that is open", async () => {
    const { self, windows, send } = startWorker(["/habits/new", "/today"]);
    const event = click();
    await send("notificationclick", event);
    expect(event.notification.close).toHaveBeenCalled();
    expect(windows[1].focus).toHaveBeenCalled();
    expect(self.clients.openWindow).not.toHaveBeenCalled();
  });

  it("opens a new window instead of leaving a form", async () => {
    const { self, windows, send } = startWorker(["/habits/new"]);
    await send("notificationclick", click());
    expect(windows[0].focus).not.toHaveBeenCalled();
    expect(self.clients.openWindow).toHaveBeenCalledWith(`${origin}/today`);
  });
});
