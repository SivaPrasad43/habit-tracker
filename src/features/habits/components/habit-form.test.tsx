import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { saveHabit } from "../actions";
import { NEW_HABIT } from "../schema";
import { HABIT_TEMPLATES } from "../templates";
import { HabitForm } from "./habit-form";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
  unstable_rethrow: vi.fn(),
}));
vi.mock("../actions", () => ({ saveHabit: vi.fn() }));
vi.mock("@/features/reminders/actions", () => ({}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

// A Thursday.
const today = "2026-12-24";

function setup(props: Partial<React.ComponentProps<typeof HabitForm>> = {}) {
  render(
    <HabitForm
      initialValues={NEW_HABIT}
      today={today}
      otherHabits={{ morning: 4, evening: 2 }}
      {...props}
    />,
  );
  return userEvent.setup();
}

const field = (name: string) => screen.getByRole("textbox", { name });

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(saveHabit).mockResolvedValue({ ok: true });
});

describe("HabitForm", () => {
  it("explains what is missing and saves nothing", async () => {
    const user = setup();

    await user.click(
      screen.getByRole("button", { name: "Add Habit to Today" }),
    );

    expect(await screen.findByText("Give your habit a name")).toBeVisible();
    expect(screen.getByText("Say what a full day looks like")).toBeVisible();
    expect(field("Habit name")).toHaveFocus();
    expect(saveHabit).not.toHaveBeenCalled();
  });

  it("fills in from a template, saves and opens Today", async () => {
    const [template] = HABIT_TEMPLATES;
    const user = setup();

    await user.click(
      screen.getByRole("button", { name: new RegExp(`^${template.name}`) }),
    );
    expect(field("Daily target")).toHaveValue(template.targetLabel);
    await user.click(
      screen.getByRole("button", { name: "Add Habit to Today" }),
    );

    await waitFor(() => expect(push).toHaveBeenCalledWith("/today"));
    expect(saveHabit).toHaveBeenCalledWith(
      { ...template, remindAt: "" },
      undefined,
    );
    expect(toast.success).toHaveBeenCalledWith(`${template.name} added`);
    expect(field("Habit name")).toHaveValue("");
  });

  it("says when a habit starts that is not planned today", async () => {
    const user = setup({
      initialValues: { ...NEW_HABIT, name: "Read", targetLabel: "15 pages" },
    });

    for (const day of ["Thursday", "Friday", "Saturday", "Sunday"]) {
      await user.click(screen.getByRole("checkbox", { name: day }));
    }
    await user.click(screen.getByRole("button", { name: "Add Habit" }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith(
        "Read added. It starts on Monday.",
      ),
    );
    expect(saveHabit).toHaveBeenCalledWith(
      expect.objectContaining({ activeDays: 0b0001110 }),
      undefined,
    );
  });

  it("keeps the reminder when a template is picked, until it is removed", async () => {
    const [template] = HABIT_TEMPLATES;
    const user = setup();
    const reminder = screen.getByLabelText("Reminder (optional)");
    expect(screen.queryByRole("status")).toBeNull();

    fireEvent.change(reminder, { target: { value: "20:30" } });
    expect(screen.getByText("08:30 PM")).toBeVisible();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "This browser cannot show notifications.",
    );
    await user.click(
      screen.getByRole("button", { name: new RegExp(`^${template.name}`) }),
    );
    expect(reminder).toHaveValue("20:30");

    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(reminder).toHaveValue("");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("keeps what was typed when saving fails", async () => {
    vi.mocked(saveHabit).mockResolvedValue({
      ok: false,
      message: "Try again.",
    });
    const user = setup({
      habitId: "breathwork",
      initialValues: { ...NEW_HABIT, name: "Read", targetLabel: "15 pages" },
    });

    await user.type(field("Habit name"), " more");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Try again."));
    expect(saveHabit).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Read more" }),
      "breathwork",
    );
    expect(field("Habit name")).toHaveValue("Read more");
    expect(push).not.toHaveBeenCalled();
  });
});
