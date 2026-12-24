import { toast } from "sonner";
import { beforeEach, expect, it, vi } from "vitest";

import { testEntry } from "@/test/fixtures";

import { logHabit, undoLog } from "../actions";
import { removeLog } from "./remove-log";

vi.mock("../actions", () => ({ logHabit: vi.fn(), undoLog: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const day = "2026-12-23";

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(undoLog).mockResolvedValue({ ok: true });
  vi.mocked(logHabit).mockResolvedValue({ ok: true });
});

it("removes a plain log without a message", async () => {
  await removeLog(testEntry({ day, status: "done" }));

  expect(undoLog).toHaveBeenCalledWith({ habitId: "breathwork", day });
  expect(toast.success).not.toHaveBeenCalled();
});

it("offers to bring back a log with a note, exactly as it was", async () => {
  await removeLog(
    testEntry({ day, status: "easier", feeling: "Calm", note: "Slept well." }),
  );

  const [, options] = vi.mocked(toast.success).mock.calls[0];
  const { onClick } = options?.action as unknown as { onClick: () => void };
  onClick();
  expect(logHabit).toHaveBeenCalledWith({
    habitId: "breathwork",
    day,
    status: "easier",
    loggedAt: "2026-12-23T07:30:00Z",
    effort: null,
    feeling: "Calm",
    note: "Slept well.",
  });
});

it("offers nothing when the log could not be removed", async () => {
  vi.mocked(undoLog).mockResolvedValue({ ok: false, message: "Not today." });
  await removeLog(testEntry({ day, status: "done", note: "Slept well." }));

  expect(toast.error).toHaveBeenCalledWith("Not today.");
  expect(toast.success).not.toHaveBeenCalled();
});
