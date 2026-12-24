import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { runAction } from "./run-action";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

beforeEach(() => vi.clearAllMocks());

describe("runAction", () => {
  it("stays quiet when the action works", async () => {
    expect(await runAction(async () => ({ ok: true }))).toBe(true);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("shows why the action failed", async () => {
    const failure = { ok: false, message: "That habit is not valid." } as const;

    expect(await runAction(async () => failure)).toBe(false);
    expect(toast.error).toHaveBeenCalledWith("That habit is not valid.");
  });

  it("says so when the server cannot be reached", async () => {
    const isOffline = runAction(() => Promise.reject(new TypeError("offline")));

    expect(await isOffline).toBe(false);
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining("Check your connection"),
    );
  });
});
