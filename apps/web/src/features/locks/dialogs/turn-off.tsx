import { useTurnOffLock } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

export function TurnOffDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const turnOff = useTurnOffLock();

  return (
    <ConfirmDialog
      title={t('lock.rules.turnOffTitle')}
      description={t('lock.rules.turnOffBody')}
      confirmLabel={t('lock.rules.turnOff')}
      pending={turnOff.isPending}
      error={turnOff.error}
      onClose={onClose}
      onConfirm={() => turnOff.mutate(undefined, { onSuccess: onClose })}
    />
  );
}
