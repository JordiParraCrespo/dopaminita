import { AppShell } from '@dopaminita/frontend-web';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useHasPin } from '@/features/locks/hooks/use-has-pin';
import { NAV } from '@/lib/nav';

/** The owner's screens, and the way between them. */
export function OwnerShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const hasPin = useHasPin();

  return (
    <AppShell
      nav={NAV.map(({ to, icon, labelKey }) => ({
        to,
        icon,
        label: t(labelKey),
        hasNews: to === '/home' && hasPin,
      }))}
    >
      {children}
    </AppShell>
  );
}
