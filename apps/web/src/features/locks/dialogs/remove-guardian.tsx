import type { GuardianEntity } from '@dopaminita/frontend-consumer';
import { useRemoveGuardian } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

export function RemoveGuardianDialog({
  guardian: { id, name, hasJoined },
  onClose,
}: {
  guardian: GuardianEntity;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const remove = useRemoveGuardian();

  return (
    <ConfirmDialog
      title={t('lock.guardians.removeTitle', { name })}
      description={
        hasJoined ? t('lock.guardians.removeBody', { name }) : t('lock.guardians.removeInvited')
      }
      confirmLabel={t('lock.guardians.remove')}
      pending={remove.isPending}
      error={remove.error}
      onClose={onClose}
      onConfirm={() => remove.mutate(id, { onSuccess: onClose })}
    />
  );
}
