import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { BadgeKey } from "../lib/badges";
import { BadgesCard } from "./badges-card";
import { JourneyMap } from "./journey-map";
import { ProfileHeader } from "./profile-header";

type Person = { days: number; badges?: BadgeKey[]; hasHabits?: boolean };

function renderJourney({ days, badges = [], hasHabits = true }: Person) {
  const progress = {
    activeDays: days,
    journeyDays: days,
    isComplete: days === 60,
  };
  const earned = new Map(badges.map((key) => [key, "2026-12-05"]));

  render(
    <>
      <ProfileHeader
        name="Maya Lin"
        avatarUrl={null}
        progress={progress}
        startedOn="2026-11-29"
        points={days === 0 ? null : 84}
        badgeCount={earned.size}
      />
      <JourneyMap progress={progress} hasHabits={hasHabits} />
      <BadgesCard earned={earned} journeyDays={days} />
    </>,
  );
}

/** What a level or badge card says, found by its name. */
function card(name: string) {
  const item = screen.getByRole("heading", { name }).closest("li");
  if (!item) throw new Error(`${name} is not in a list`);
  return within(item);
}

describe("Journey", () => {
  it.each<
    Person & { level: string; checkpoint: string; saved: number; next: string }
  >([
    {
      days: 0,
      level: "Level 1 · First Spark",
      checkpoint: "First checkpoint at Day 7",
      saved: 0,
      next: "8 days away",
    },
    {
      days: 6,
      level: "Level 1 · First Spark",
      checkpoint: "First checkpoint at Day 7",
      saved: 0,
      next: "2 days away",
    },
    {
      days: 7,
      badges: ["seven_day_fire"],
      level: "Level 1 · First Spark",
      checkpoint: "Checkpoint saved at Day 7",
      saved: 0,
      next: "1 day away",
    },
    {
      days: 24,
      badges: ["seven_day_fire", "twenty_one_day_save"],
      level: "Level 3 · Steady Ground",
      checkpoint: "Checkpoint saved at Day 24",
      saved: 2,
      next: "Checkpoint saved",
    },
    {
      days: 60,
      badges: [
        "seven_day_fire",
        "twenty_one_day_save",
        "thirty_day_hero",
        "sixty_day_peak",
      ],
      level: "Level 8 · 60-Day Horizon",
      checkpoint: "Checkpoint saved at Day 60",
      saved: 8,
      next: "Checkpoint saved",
    },
  ])(
    "is right after $days active days",
    ({ level, checkpoint, saved, next, ...person }) => {
      renderJourney(person);
      const badgeCount = person.badges?.length ?? 0;

      expect(screen.getByText(level)).toBeInTheDocument();
      expect(screen.getByText(new RegExp(checkpoint))).toBeInTheDocument();
      expect(screen.getByText(`Day ${person.days} / 60`)).toBeInTheDocument();
      expect(screen.queryAllByText("Checkpoint saved")).toHaveLength(saved);
      expect(card("Morning Anchor").getByText(next)).toBeInTheDocument();
      expect(screen.getByText(`${badgeCount} / 6`)).toBeInTheDocument();
      expect(screen.queryAllByText(/^Earned/)).toHaveLength(badgeCount);
    },
  );

  it("marks the current level", () => {
    renderJourney({ days: 24 });
    const current = screen
      .getAllByRole("listitem")
      .filter((item) => item.ariaCurrent === "step");
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("Steady Ground");
  });

  it("starts with the first habit", () => {
    renderJourney({ days: 0, hasHabits: false });
    expect(screen.getByText("0 pts")).toBeInTheDocument();
    // A journey that lost all its logs has not started.
    expect(screen.queryByText(/Started/)).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Create First Habit" }),
    ).toHaveAttribute("href", "/habits/new");
  });

  it("offers no first step once it began", () => {
    renderJourney({ days: 6 });
    expect(screen.getByText(/Started Nov 29, 2026/)).toBeInTheDocument();
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
