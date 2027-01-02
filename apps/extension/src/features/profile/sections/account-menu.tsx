import {
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
} from '@dopaminita/design-system-web';
import { ExternalLink, LogOut, Settings } from '@dopaminita/design-system-web/icons';
import { useMyProfile } from '@dopaminita/frontend-consumer/react';
import { useLogout } from '@dopaminita/frontend-core/react';
import { useTranslation } from 'react-i18next';
import { Person } from '@/features/profile/components/person';
import { LINKS } from '@/lib/nav';
import { broadcast } from '@/runtime/messaging';

/** Who is signed in, where else to go, and the way out. */
export function AccountMenu() {
  const { t } = useTranslation();
  const { data: user } = useMyProfile();
  // The broadcast is the hook's, not `mutate`'s: signing out unmounts this
  // component before a `mutate` callback could run (see `SignIn`).
  const logout = useLogout({ onSuccess: () => void broadcast('session/changed') });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<IconButton variant="ghost" size="default" />}>
        {/* Said as well as the initials, and not in their place: who talks to Chrome says what they see. */}
        <span className="sr-only">{t('extension.nav.account')}</span>
        <Avatar className="size-9">
          <AvatarFallback>{user?.initials ?? ''}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {user ? (
          <>
            <div className="px-2 py-1.5">
              <Person user={user} />
            </div>
            <DropdownMenuSeparator />
          </>
        ) : null}
        <DropdownMenuItem onClick={() => void LINKS.app()}>
          <ExternalLink className="size-4" />
          {t('extension.nav.openApp')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => void LINKS.settings()}>
          <Settings className="size-4" />
          {t('extension.nav.settings')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={logout.isPending} onClick={() => logout.mutate()}>
          <LogOut className="size-4" />
          {t('extension.nav.signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
