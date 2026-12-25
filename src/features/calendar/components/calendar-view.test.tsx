import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { logHabit, undoLog } from "@/features/logs/actions";
import { testEntry, testHabit } from "@/test/fixtures";

import { CalendarView } from "./calendar-view";

vi.mock("@/features/logs/actions", () => ({
  logHabit: vi.fn(),
  undoLog: vi.fn(),
}));
vi.mock("@/features/travel/actions", () => ({
  saveTrip: vi.fn(),
  deleteTrip: vi.fn(),
}));

const day = "2026-12-23";
const today = "2026-12-24";

function calendar(month = "2026-12") {
  return (
    <CalendarView
      month={month}
      today={today}
      habits={[
        testHabit(),
        testHabit({ id: "hydrate", name: "Hydrate", category: "health" }),
      ]}
      savedEntries={[
        testEntry({ day }),
        testEntry({ day, habitId: "hydrate", status: "done" }),
        testEntry({ day: today, isQuiet: false }),
        testEntry({ day: "2026-12-25", isQuiet: false }),
      ]}
      easierDays={[]}
      trips={[]}
    />
  );
}

const cell = (name: RegExp) => screen.getByRole("button", { name });
const selectedCells = () =>
  screen
    .getAllByRole("button")
    .filter((button) => button.closest("td[aria-selected=true]"));

beforeEach(() => {
  vi.clearAllMocks();
  // Never answers, so what the screen shows is what it showed at once.
  vi.mocked(logHabit).mockReturnValue(new Promise(() => {}));
  vi.mocked(undoLog).mockReturnValue(new Promise(() => {}));
});

describe("CalendarView", () => {
  it("opens on today and shows another day when it is picked", async () => {
    render(calendar());
    expect(screen.getByText("0 of 1 Logged")).toBeInTheDocument();

    await userEvent.click(cell(/December 23: 1 of 2 logged/));
    expect(screen.getByText("1 of 2 Logged")).toBeInTheDocument();
  });

  it("logs a past day and counts it at once", async () => {
    render(calendar());
    await userEvent.click(cell(/December 23/));
    await userEvent.click(cell(/^Done: Breathwork/));

    expect(logHabit).toHaveBeenCalledWith({
      habitId: "breathwork",
      day,
      status: "done",
    });
    expect(screen.getByText("2 of 2 Logged")).toBeInTheDocument();
    expect(cell(/December 23: 2 of 2 logged/)).toBeInTheDocument();
  });

  it("removes a log with a second tap", async () => {
    render(calendar());
    await userEvent.click(cell(/December 23/));
    await userEvent.click(cell(/^Done: Hydrate/));

    expect(undoLog).toHaveBeenCalledWith({ habitId: "hydrate", day });
    expect(screen.getByText("0 of 2 Logged")).toBeInTheDocument();
  });

  it("does not let a future day be logged", async () => {
    render(calendar());
    await userEvent.click(cell(/December 25/));

    expect(screen.getByText("1 Planned")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Done:/ })).toBeNull();
  });

  it("filters the month and the day by category", async () => {
    render(calendar());
    await userEvent.click(cell(/December 23/));
    await userEvent.click(screen.getByRole("radio", { name: "Health" }));

    expect(cell(/December 23: 1 of 1 logged/)).toBeInTheDocument();
    expect(screen.queryByText("Breathwork")).toBeNull();
  });

  it("moves between days with the arrow keys, inside the month", async () => {
    render(calendar());
    await userEvent.click(cell(/December 24/));

    await userEvent.keyboard("{ArrowUp}{ArrowLeft}");
    expect(cell(/December 16/)).toHaveFocus();
    expect(selectedCells()).toEqual([cell(/December 16/)]);

    await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect(cell(/December 30/)).toHaveFocus();
  });

  it("picks a day that is on screen after changing the month", () => {
    const { rerender } = render(calendar());
    rerender(calendar("2026-11"));

    expect(selectedCells()).toEqual([cell(/November 30/)]);
    expect(screen.getByText("Back to this month")).toBeInTheDocument();
  });
});
