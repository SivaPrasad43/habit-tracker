"use client";

import { cn } from "@/lib/utils";

import { CATEGORIES } from "../lib/categories";
import { DAY_WINDOWS } from "../lib/day-windows";
import type { HabitTemplate } from "../templates";
import { HabitIcon } from "./habit-icon";

type TemplatePickerProps = {
  templates: readonly HabitTemplate[];
  selectedName: string;
  onPick: (template: HabitTemplate) => void;
};

export function TemplatePicker({
  templates,
  selectedName,
  onPick,
}: TemplatePickerProps) {
  return (
    <section aria-labelledby="habit-templates" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="habit-templates" className="text-sm font-medium">
          Popular templates
        </h2>
        <p className="text-xs text-muted-foreground">Tap to prefill</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {templates.map((template) => {
          const { name, category, dayWindow, easierLabel, icon } = template;
          const isSelected = name === selectedName;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onPick(template)}
              className={cn(
                "flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isSelected
                  ? ["border-foreground", CATEGORIES[category].className]
                  : "bg-muted hover:bg-accent",
              )}
            >
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{name}</span>
                <span className="text-xs">
                  {CATEGORIES[category].label} · {DAY_WINDOWS[dayWindow]} ·
                  Easier: {easierLabel}
                </span>
              </span>
              <HabitIcon name={icon} className="size-4 shrink-0" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
