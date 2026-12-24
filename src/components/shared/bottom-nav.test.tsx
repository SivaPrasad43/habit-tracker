import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { describe, expect, it, vi } from "vitest";

import { BottomNav } from "./bottom-nav";
import { isActiveTab } from "./nav-items";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));

describe("isActiveTab", () => {
  it.each([
    ["/today", "/today", true],
    ["/today", "/stats", false],
    ["/habits/new", "/today", true],
    ["/habits/123", "/calendar", false],
    ["/calendar/2026-12", "/calendar", true],
    ["/statistics", "/stats", false],
  ])("path %s with tab %s is %s", (pathname, href, expected) => {
    expect(isActiveTab(pathname, href)).toBe(expected);
  });
});

describe("BottomNav", () => {
  it("shows all four tabs and marks only the current one", () => {
    vi.mocked(usePathname).mockReturnValue("/calendar");
    render(<BottomNav />);

    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(
      ["Today", "Calendar", "Stats", "Journey"],
    );
    expect(screen.getByRole("link", { current: "page" })).toHaveTextContent(
      "Calendar",
    );
  });
});
