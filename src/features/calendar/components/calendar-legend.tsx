import { Plane } from "lucide-react";

export function CalendarLegend() {
  return (
    <ul
      aria-label="Legend"
      className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium"
    >
      <li className="flex items-center gap-1.5">
        <span className="size-3 rounded-xs bg-lime" />
        All done
      </li>
      <li className="flex items-center gap-1.5">
        <span className="size-3 rounded-xs bg-easier" />
        Easier Day
      </li>
      <li className="flex items-center gap-1.5">
        <Plane className="size-3" aria-hidden="true" />
        Trip
      </li>
    </ul>
  );
}
