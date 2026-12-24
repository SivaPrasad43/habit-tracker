"use client";

import { useId } from "react";

import { Choice } from "@/features/habits/components/choice";
import {
  CATEGORIES,
  type Category,
  CATEGORY_KEYS,
} from "@/features/habits/lib/categories";
import { cn } from "@/lib/utils";

type CategoryFilterProps = {
  /** Null shows all of them. */
  category: Category | null;
  onChange: (category: Category | null) => void;
};

export function CategoryFilter({ category, onChange }: CategoryFilterProps) {
  const name = useId();

  return (
    <fieldset className="flex flex-wrap gap-1.5">
      <legend className="sr-only">Show habits from</legend>
      <Choice
        type="radio"
        name={name}
        checked={category === null}
        onChange={() => onChange(null)}
        className="bg-card has-checked:bg-primary has-checked:text-primary-foreground max-sm:px-3"
      >
        All
      </Choice>
      {CATEGORY_KEYS.map((key) => {
        const { label, className, markClassName } = CATEGORIES[key];
        return (
          <Choice
            key={key}
            type="radio"
            name={name}
            checked={category === key}
            onChange={() => onChange(key)}
            className={cn("gap-1.5 max-sm:px-3", className)}
          >
            <CategoryMark className={markClassName} />
            {label}
          </Choice>
        );
      })}
    </fieldset>
  );
}

function CategoryMark({ className }: { className: string }) {
  return (
    <span className="rounded-full bg-card p-1" aria-hidden="true">
      <span className={cn("block size-2 rounded-full", className)} />
    </span>
  );
}
