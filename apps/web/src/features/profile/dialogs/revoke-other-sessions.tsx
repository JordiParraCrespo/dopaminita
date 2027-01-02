import { useRevokeOtherProfileSessions } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/** Asks before signing every other device out at once, and owns that revoke. */
export function RevokeOtherSessionsDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const revokeOthers = useRevokeOtherProfileSessions();

  return (
    <ConfirmDialog
      title={t('settings.sessions.revokeOthersTitle')}
      description={t('settings.sessions.revokeOthersDescription')}
      confirmLabel={t('settings.sessions.signOutAll')}
      pending={revokeOthers.isPending}
      error={revokeOthers.error}
      onClose={onClose}
      // On the call, not the hook: a late answer must not close a dialog opened since.
      onConfirm={() => revokeOthers.mutate(undefined, { onSuccess: onClose })}
    />
  );
}
