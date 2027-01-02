import type { DeviceEntity } from '@dopaminita/frontend-consumer';
import { useRemoveDevice } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

export function RemoveDeviceDialog({
  device: { id, name },
  onClose,
}: {
  device: DeviceEntity;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const remove = useRemoveDevice();

  return (
    <ConfirmDialog
      title={t('lock.devices.removeTitle', { name })}
      description={t('lock.devices.removeBody')}
      confirmLabel={t('lock.devices.remove')}
      pending={remove.isPending}
      error={remove.error}
      onClose={onClose}
      onConfirm={() => remove.mutate(id, { onSuccess: onClose })}
    />
  );
}
