import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Habit } from "@/features/habits/queries";
import { logHabit } from "@/features/logs/actions";
import type { HabitEntry } from "@/features/logs/lib/entries";
import { testEntry, testHabit } from "@/test/fixtures";

import { HabitDetailView } from "./habit-detail-view";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));
vi.mock("@/features/habits/actions", () => ({}));
vi.mock("@/features/logs/actions", () => ({ logHabit: vi.fn() }));

const today = "2026-12-24";

function detail(savedEntries: HabitEntry[], habit: Partial<Habit> = {}) {
  return (
    <HabitDetailView
      habit={testHabit(habit)}
      savedEntries={savedEntries}
      stats={{ activeDays: 1, easierDays: 0, bestRun: 1 }}
      usualTime={null}
      isEasierDay={false}
      trips={[]}
      historyStart="2026-12-20"
      today={today}
      timezone="UTC"
    />
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(logHabit).mockReturnValue(new Promise(() => {}));
});

describe("HabitDetailView", () => {
  it("fills in a past day everywhere on the page", async () => {
    render(
      detail([
        testEntry({ day: "2026-12-22", status: "done" }),
        testEntry({ day: "2026-12-23" }),
      ]),
    );
    expect(screen.getByText("1 of last 2 days")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Easier: December 23" }),
    );
    expect(logHabit).toHaveBeenCalledWith({
      habitId: "breathwork",
      day: "2026-12-23",
      status: "easier",
    });
    expect(screen.getByText("2 of last 2 days")).toBeInTheDocument();
    expect(screen.getByText("Dec 23: Easier")).toBeInTheDocument();
    expect(
      screen.getByText("Wednesday: 0 done, 1 easier, 0 quiet"),
    ).toBeInTheDocument();
  });

  it("can log a day that was not planned", async () => {
    render(detail([]));
    expect(screen.getByText(/Not planned today/)).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Mark as Complete" }),
    );
    expect(logHabit).toHaveBeenCalledWith({
      habitId: "breathwork",
      day: today,
      status: "done",
    });
    expect(
      screen.getByRole("button", { name: "Undo Today" }),
    ).toBeInTheDocument();
  });

  it("opens the note of the day that is picked", async () => {
    render(
      detail([
        testEntry({ day: "2026-12-22", status: "done", note: "Slept well." }),
        testEntry({ day: "2026-12-23", status: "done", note: "Tired." }),
      ]),
    );
    expect(screen.getByRole("textbox")).toHaveValue("Tired.");

    await userEvent.click(screen.getByRole("button", { name: /^Tue, Dec 22/ }));
    expect(screen.getByRole("textbox")).toHaveValue("Slept well.");
  });

  it("offers an archived habit to be restored, not logged", () => {
    render(detail([], { isArchived: true }));
    expect(
      screen.getByRole("button", { name: "Restore Breathwork" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Mark as Complete")).toBeNull();
    expect(screen.queryByRole("link", { name: "Edit Habit" })).toBeNull();
  });
});
