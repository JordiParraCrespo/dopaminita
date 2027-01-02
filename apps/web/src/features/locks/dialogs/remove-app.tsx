import type { BlockEntity } from '@dopaminita/frontend-consumer';
import { useLock, useRemoveBlock } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

export function RemoveAppDialog({ block, onClose }: { block: BlockEntity; onClose: () => void }) {
  const { t } = useTranslation();
  const { data: lock } = useLock();
  const remove = useRemoveBlock();

  return (
    <ConfirmDialog
      title={t('lock.apps.removeTitle', { name: block.name })}
      description={t(lock?.isOn ? 'lock.apps.removeBody' : 'lock.apps.removeBodySetup')}
      confirmLabel={t('lock.apps.remove')}
      pending={remove.isPending}
      error={remove.error}
      onClose={onClose}
      onConfirm={() => remove.mutate(block.id, { onSuccess: onClose })}
    />
  );
}
