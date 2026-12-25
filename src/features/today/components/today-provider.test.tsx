import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { logHabit, undoLog } from "@/features/logs/actions";
import type { DayHabit } from "@/features/logs/queries";
import type { ActionResult } from "@/lib/action-result";

import { HabitGroups } from "./habit-groups";
import { TodayProvider } from "./today-provider";

vi.mock("@/features/logs/actions", () => ({
  logHabit: vi.fn(),
  undoLog: vi.fn(),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const habit: DayHabit = {
  id: "breathwork",
  name: "Breathwork",
  category: "mind",
  icon: "wind",
  room: null,
  dayWindow: "morning",
  targetLabel: "10 min",
  easierLabel: "3 min",
  status: null,
  loggedAt: null,
  effort: null,
  feeling: null,
  note: null,
};

function screenWith(habits: DayHabit[]) {
  return (
    <TodayProvider
      day="2026-12-24"
      timezone="Asia/Kolkata"
      isEasierDay={false}
      habits={habits}
    >
      <HabitGroups />
    </TodayProvider>
  );
}

/** An action the test finishes by hand. */
function pendingAction() {
  let finish!: (result: ActionResult) => void;
  const result = new Promise<ActionResult>((resolve) => (finish = resolve));
  return { result, finish };
}

const check = () => screen.getByRole("button", { name: /^(Log )?Breathwork/ });

beforeEach(() => vi.clearAllMocks());

describe("TodayProvider", () => {
  it("shows a check-off before the server answers", async () => {
    const { result, finish } = pendingAction();
    vi.mocked(logHabit).mockReturnValue(result);
    const { rerender } = render(screenWith([habit]));

    await userEvent.click(check());

    expect(check()).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("1 of 1")).toBeInTheDocument();
    expect(logHabit).toHaveBeenCalledWith({
      habitId: "breathwork",
      day: "2026-12-24",
      status: "done",
    });

    // The saved habit arrives with the answer.
    rerender(
      screenWith([
        { ...habit, status: "done", loggedAt: "2026-12-24T01:35:00Z" },
      ]),
    );
    finish({ ok: true });
    expect(await screen.findByText("07:05 AM")).toBeInTheDocument();
  });

  it("goes back and says why when the server refuses", async () => {
    vi.mocked(logHabit).mockResolvedValue({ ok: false, message: "Not today." });
    render(screenWith([habit]));

    await userEvent.click(check());

    await waitFor(() =>
      expect(check()).toHaveAttribute("aria-pressed", "false"),
    );
    expect(toast.error).toHaveBeenCalledWith("Not today.");
  });

  it("shows an undo before the server answers", async () => {
    const { result, finish } = pendingAction();
    vi.mocked(undoLog).mockReturnValue(result);
    render(
      screenWith([
        { ...habit, status: "done", loggedAt: "2026-12-24T01:35:00Z" },
      ]),
    );

    await userEvent.click(check());

    expect(check()).toHaveAttribute("aria-pressed", "false");
    expect(undoLog).toHaveBeenCalledWith({
      habitId: "breathwork",
      day: "2026-12-24",
    });
    finish({ ok: true });
  });
});
