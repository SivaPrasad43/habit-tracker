import { Skeleton } from "@/components/ui/skeleton";

import { getProfile } from "../queries";
import { AccountDropdown } from "./account-dropdown";

export async function AccountMenu() {
  return <AccountDropdown {...await getProfile()} />;
}

export function AccountMenuSkeleton() {
  return <Skeleton className="size-11 rounded-full" />;
}
