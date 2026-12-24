import { Suspense } from "react";

import { AppShell } from "@/components/shared/app-shell";
import {
  AccountMenu,
  AccountMenuSkeleton,
} from "@/features/auth/components/account-menu";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      account={
        <Suspense fallback={<AccountMenuSkeleton />}>
          <AccountMenu />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
