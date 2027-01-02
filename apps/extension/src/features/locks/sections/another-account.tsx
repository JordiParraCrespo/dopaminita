import { Button } from '@dopaminita/design-system-web';
import { useLogout } from '@dopaminita/frontend-core/react';
import { useTranslation } from 'react-i18next';
import { broadcast } from '@/runtime/messaging';

/** Somebody signed in with an account this Chrome does not answer to. */
export function AnotherAccount() {
  const { t } = useTranslation();
  const logout = useLogout({ onSuccess: () => void broadcast('session/changed') });

  return (
    <div className="flex flex-col items-start gap-4 text-left">
      <div className="flex flex-col gap-1">
        <h2 className="text-md font-semibold text-ink-900">{t('extension.another.title')}</h2>
        <p className="text-sm leading-normal text-ink-600">{t('extension.another.body')}</p>
      </div>
      <Button
        type="button"
        variant="secondary"
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        {t('extension.nav.signOut')}
      </Button>
    </div>
  );
}
