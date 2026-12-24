import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { HabitTile } from "./habit-tile";

const habit = {
  name: "Breathwork",
  category: "mind",
  icon: "wind",
  room: "Bed",
  targetLabel: "10 min",
  easierLabel: "3 min",
  status: null,
} as const;

function setup(props: Partial<React.ComponentProps<typeof HabitTile>> = {}) {
  const onLog = vi.fn();
  const onUndo = vi.fn();
  render(<HabitTile habit={habit} onLog={onLog} onUndo={onUndo} {...props} />);
  return { onLog, onUndo, user: userEvent.setup() };
}

describe("HabitTile", () => {
  it("logs the full version with the check and the easier one beside it", async () => {
    const { onLog, user } = setup();

    await user.click(screen.getByRole("button", { name: "Log Breathwork" }));
    await user.click(screen.getByRole("button", { name: "Easier: 3 min" }));

    expect(onLog.mock.calls).toEqual([["done"], ["easier"]]);
  });

  it("swaps the two on an Easier Day", async () => {
    const { onLog, user } = setup({ isEasierDay: true });

    await user.click(screen.getByRole("button", { name: "Log Breathwork" }));
    await user.click(screen.getByRole("button", { name: "Full: 10 min" }));

    expect(onLog.mock.calls).toEqual([["easier"], ["done"]]);
  });

  it("can be undone from the check and from the button", async () => {
    const { onUndo, user } = setup({
      habit: { ...habit, status: "easier" },
      loggedTime: "07:05 AM",
    });

    expect(screen.getByText("Easier · 07:05 AM")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { pressed: true }));
    await user.click(screen.getByRole("button", { name: "Undo Breathwork" }));

    expect(onUndo).toHaveBeenCalledTimes(2);
  });

  it("counts a double-click once", async () => {
    const { onLog, user } = setup();
    await user.dblClick(screen.getByRole("button", { name: "Log Breathwork" }));
    expect(onLog).toHaveBeenCalledTimes(1);
  });

  it("offers no easier version when the habit has none", () => {
    setup({ habit: { ...habit, easierLabel: null } });
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});
