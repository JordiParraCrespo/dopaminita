import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@dopaminita/design-system-web';
import { useMyProfile } from '@dopaminita/frontend-consumer/react';
import { useLogout } from '@dopaminita/frontend-core/react';
import { useTranslation } from 'react-i18next';
import { Person } from '@/features/profile/components/person';
import { broadcast } from '@/runtime/messaging';

/** Who is signed in, and signing out. */
export function AccountCard() {
  const { t } = useTranslation();
  const { data: user } = useMyProfile();
  // The broadcast is the hook's, not `mutate`'s: signing out unmounts this
  // component before a `mutate` callback could run (see `SignIn`).
  const logout = useLogout({ onSuccess: () => void broadcast('session/changed') });

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('extension.options.accountTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4">
          {user ? <Person user={user} /> : <Skeleton className="h-9 w-48" />}
          <Button
            variant="secondary"
            size="sm"
            disabled={logout.isPending}
            onClick={() => logout.mutate()}
          >
            {t('extension.nav.signOut')}
          </Button>
        </div>
        <p className="mt-3 text-sm leading-normal text-ink-600">{t('extension.options.stays')}</p>
      </CardContent>
    </Card>
  );
}
