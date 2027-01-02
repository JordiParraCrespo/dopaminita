import { Avatar, AvatarFallback } from '@dopaminita/design-system-web';
import type { ProfileEntity } from '@dopaminita/frontend-consumer';

/** Who is signed in, on one line. */
export function Person({ user }: { user: ProfileEntity }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="size-9" aria-hidden="true">
        <AvatarFallback>{user.initials}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-ink-900">{user.fullName}</p>
        <p className="truncate text-xs text-ink-600">{user.email}</p>
      </div>
    </div>
  );
}
