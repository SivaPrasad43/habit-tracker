import type { Route } from "next";
import {
  CalendarDays,
  ChartNoAxesColumn,
  Compass,
  SquareCheckBig,
  type LucideIcon,
} from "lucide-react";

type NavItem = { href: Route; label: string; icon: LucideIcon };

export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/today", label: "Today", icon: SquareCheckBig },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/stats", label: "Stats", icon: ChartNoAxesColumn },
  { href: "/journey", label: "Journey", icon: Compass },
];

/** Habit pages have no tab of their own, so they belong to Today. */
export function isActiveTab(pathname: string, href: string): boolean {
  if (href === "/today" && pathname.startsWith("/habits")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}
