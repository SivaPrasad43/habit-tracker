import { Skeleton } from "@/components/ui/skeleton";

import { getProfile } from "../queries";
import { AccountDropdown } from "./account-dropdown";
import { TimezoneSync } from "./timezone-sync";

export async function AccountMenu() {
  const { displayName, email, avatarUrl, timezone } = await getProfile();

  return (
    <>
      <AccountDropdown name={displayName} email={email} avatarUrl={avatarUrl} />
      {!timezone && <TimezoneSync />}
    </>
  );
}

export function AccountMenuSkeleton() {
  return <Skeleton className="size-11 rounded-full" />;
}
