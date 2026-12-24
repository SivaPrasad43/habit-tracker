import { Skeleton } from "@/components/ui/skeleton";
import { getUserClock } from "@/features/auth/queries";
import { getIsEasierDay } from "@/features/logs/queries";

import { EasierDaySwitch } from "./easier-day-switch";

export async function EasierDayControl() {
  const { today } = await getUserClock();
  return <EasierDaySwitch day={today} isOn={await getIsEasierDay(today)} />;
}

export function EasierDayControlSkeleton() {
  return <Skeleton className="h-11 w-11 rounded-full sm:w-40" />;
}
