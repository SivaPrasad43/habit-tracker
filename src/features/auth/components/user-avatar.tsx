import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import { initials } from "../lib/initials";

type UserAvatarProps = {
  name: string;
  avatarUrl: string | null;
  className?: string;
};

/** The name is always shown close by, so the picture itself has none. */
export function UserAvatar({ name, avatarUrl, className }: UserAvatarProps) {
  return (
    <Avatar className={className}>
      {avatarUrl && (
        // Google's image host refuses requests that carry a referrer.
        <AvatarImage src={avatarUrl} alt="" referrerPolicy="no-referrer" />
      )}
      <AvatarFallback
        aria-hidden="true"
        className="bg-transparent font-semibold text-foreground"
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
