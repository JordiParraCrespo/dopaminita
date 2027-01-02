import type { UserSessionEntity } from '@dopaminita/frontend-consumer';
import { useRevokeProfileSession } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/**
 * Asks before signing a device out, and owns the revoke — so its pending state
 * is this one session's, not the whole list's.
 */
export function RevokeSessionDialog({
  session,
  onClose,
}: {
  session: UserSessionEntity;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const revoke = useRevokeProfileSession();

  return (
    <ConfirmDialog
      title={t('settings.sessions.revokeTitle', {
        device: session.deviceLabel ?? t('settings.sessions.unknownDevice'),
      })}
      description={t('settings.sessions.revokeDescription')}
      confirmLabel={t('settings.sessions.signOut')}
      pending={revoke.isPending}
      error={revoke.error}
      onClose={onClose}
      // On the call, not the hook: a dialog dismissed while this was pending has
      // unmounted, and a late answer must not close the one opened since.
      onConfirm={() => revoke.mutate(session.id, { onSuccess: onClose })}
    />
  );
}
