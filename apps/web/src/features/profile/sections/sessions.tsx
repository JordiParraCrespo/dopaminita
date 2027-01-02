import { Button } from '@dopaminita/design-system-web';
import { LogOut } from '@dopaminita/design-system-web/icons';
import type { UserSessionEntity } from '@dopaminita/frontend-consumer';
import { useProfileSessions } from '@dopaminita/frontend-consumer/react';
import { LoadFailed, SectionCard, SectionHead } from '@dopaminita/frontend-web';
import { useNow } from '@dopaminita/react-hooks';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PaneSkeleton } from '@/features/profile/components/pane-skeleton';
import { SessionRow } from '@/features/profile/components/session-row';
import { RevokeOtherSessionsDialog } from '@/features/profile/dialogs/revoke-other-sessions';
import { RevokeSessionDialog } from '@/features/profile/dialogs/revoke-session';

/** How often "2 minutes ago" moves on: the age is worded to the minute. */
const LAST_SEEN_TICK_MS = 60_000;

/** Everywhere the owner is signed in, with a way to end any of it. */
export function SessionsSection() {
  const { t } = useTranslation();
  const { data: sessions, error, isPending, isFetching, refetch } = useProfileSessions();
  const [revoking, setRevoking] = useState<UserSessionEntity | null>(null);
  const [isRevokingOthers, setRevokingOthers] = useState(false);
  const now = useNow(LAST_SEEN_TICK_MS);

  if (isPending) return <PaneSkeleton />;
  if (!sessions) return <LoadFailed error={error} isRetrying={isFetching} onRetry={refetch} />;

  const hasOthers = sessions.some((session) => !session.current);

  return (
    <>
      <SectionHead title={t('settings.sessions.title')} sub={t('settings.sessions.description')} />
      <SectionCard>
        {sessions.map((session) => (
          <SessionRow
            key={session.id}
            session={session}
            now={now}
            onSignOut={() => setRevoking(session)}
          />
        ))}
      </SectionCard>
      {/* Or someone would sign their phone out to get at what it blocks. */}
      <p className="mt-4 px-1 text-sm text-pretty text-ink-600">{t('settings.sessions.note')}</p>
      {hasOthers ? (
        <Button
          type="button"
          variant="secondary"
          className="mt-5"
          onClick={() => setRevokingOthers(true)}
        >
          <LogOut />
          {t('settings.sessions.signOutAll')}
        </Button>
      ) : null}
      {revoking ? (
        <RevokeSessionDialog session={revoking} onClose={() => setRevoking(null)} />
      ) : null}
      {isRevokingOthers ? (
        <RevokeOtherSessionsDialog onClose={() => setRevokingOthers(false)} />
      ) : null}
    </>
  );
}
