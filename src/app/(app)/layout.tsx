import { Suspense } from "react";

import { AppShell } from "@/components/shared/app-shell";
import {
  AccountMenu,
  AccountMenuSkeleton,
} from "@/features/auth/components/account-menu";
import { ClockSync } from "@/features/auth/components/clock-sync";
import {
  JourneyCaption,
  JourneyCaptionSkeleton,
} from "@/features/journey/components/journey-caption";
import { PushSync } from "@/features/reminders/components/push-sync";
import {
  EasierDayControl,
  EasierDayControlSkeleton,
} from "@/features/today/components/easier-day-control";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      caption={
        <Suspense fallback={<JourneyCaptionSkeleton />}>
          <JourneyCaption />
        </Suspense>
      }
      controls={
        <Suspense fallback={<EasierDayControlSkeleton />}>
          <EasierDayControl />
        </Suspense>
      }
      account={
        <Suspense fallback={<AccountMenuSkeleton />}>
          <AccountMenu />
        </Suspense>
      }
    >
      {children}
      <Suspense>
        <ClockSync />
      </Suspense>
      <PushSync />
    </AppShell>
  );
}
