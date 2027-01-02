import { Badge, Button } from '@dopaminita/design-system-web';
import { Monitor, Smartphone } from '@dopaminita/design-system-web/icons';
import type { UserSessionEntity } from '@dopaminita/frontend-consumer';
import {
  formatRelativeTime,
  RowControl,
  RowMedia,
  RowMeta,
  SectionRow,
  useLocale,
} from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/** One place the owner is signed in, and the way to end it. */
export function SessionRow({
  session,
  now,
  onSignOut,
}: {
  session: UserSessionEntity;
  /** The list's one clock, which every row is read against. */
  now: number;
  onSignOut: () => void;
}) {
  const { t } = useTranslation();
  const locale = useLocale();

  const DeviceIcon = session.deviceKind === 'mobile' ? Smartphone : Monitor;
  const lastSeen =
    formatRelativeTime(session.lastSeenAt, locale, new Date(now)) ??
    t('settings.sessions.activeNow');

  return (
    <SectionRow>
      <RowMedia>
        <DeviceIcon className="text-ink-600" />
      </RowMedia>
      <RowMeta
        name={session.deviceLabel ?? t('settings.sessions.unknownDevice')}
        description={`${session.ipAddress ?? t('settings.sessions.unknownLocation')} · ${lastSeen}`}
      />
      <RowControl>
        {session.current ? (
          <Badge variant="active">{t('settings.sessions.thisDevice')}</Badge>
        ) : (
          <Button type="button" variant="ghost" size="sm" onClick={onSignOut}>
            {t('settings.sessions.signOut')}
          </Button>
        )}
      </RowControl>
    </SectionRow>
  );
}
