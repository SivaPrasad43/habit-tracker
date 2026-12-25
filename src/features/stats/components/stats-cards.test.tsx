import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { DaySummary } from "@/features/logs/queries";

import { CategoryCard } from "./category-card";
import { RhythmCard } from "./rhythm-card";
import { UnlockBanner } from "./unlock-banner";

function summary(values: Partial<DaySummary>): DaySummary {
  return {
    day: "2026-12-23",
    scheduled: 0,
    done: 0,
    easier: 0,
    quiet: 0,
    isEasierDay: false,
    isTravel: false,
    ...values,
  };
}

describe("RhythmCard", () => {
  it("adds the days up", () => {
    const days = [
      summary({ scheduled: 6, done: 3, easier: 1, quiet: 2 }),
      summary({ scheduled: 6, done: 2, easier: 2, isEasierDay: true }),
      summary({ scheduled: 6, quiet: 6 }),
      summary({ scheduled: 6, isTravel: true }),
    ];
    render(<RhythmCard period="Last 7 days" days={days} />);

    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("8 of 16 logged")).toBeInTheDocument();
    expect(screen.getByText("2 active days")).toBeInTheDocument();
    expect(screen.getByText("1 Easier Day")).toBeInTheDocument();
  });

  it("shows no percentage when nothing was planned", () => {
    render(<RhythmCard period="Last 7 days" days={[summary({})]} />);
    expect(screen.getByText("Nothing planned yet")).toBeInTheDocument();
    expect(screen.queryByText(/%/)).not.toBeInTheDocument();
  });
});

describe("CategoryCard", () => {
  it("lists every category, also those without habits", () => {
    render(
      <CategoryCard
        categories={[{ category: "mind", done: 5, easier: 1, quiet: 2 }]}
      />,
    );
    expect(screen.getByText("75%")).toBeInTheDocument();
    expect(screen.getAllByText("None planned")).toHaveLength(3);
  });
});

describe("UnlockBanner", () => {
  it("starts with the first habit", () => {
    render(<UnlockBanner activeDays={0} hasHabits={false} />);
    expect(
      screen.getByRole("link", { name: "Create First Habit" }),
    ).toHaveAttribute("href", "/habits/new");
  });

  it("says how many days are left", () => {
    render(<UnlockBanner activeDays={2} hasHabits />);
    expect(screen.getByText(/2 days in, 1 to go/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Log Today" })).toHaveAttribute(
      "href",
      "/today",
    );
  });
});
