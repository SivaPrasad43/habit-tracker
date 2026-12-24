import { Skeleton } from "@/components/ui/skeleton";

import { getProfile } from "../queries";
import { AccountDropdown } from "./account-dropdown";

export async function AccountMenu() {
  const { displayName, email, avatarUrl } = await getProfile();

  return (
    <AccountDropdown name={displayName} email={email} avatarUrl={avatarUrl} />
  );
}

export function AccountMenuSkeleton() {
  return <Skeleton className="size-11 rounded-full" />;
}
