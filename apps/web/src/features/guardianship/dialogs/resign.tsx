import { useResignGuardian } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

export function ResignDialog({
  guardianId,
  owner,
  onResigned,
  onClose,
}: {
  guardianId: string;
  owner: string;
  onResigned: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const resign = useResignGuardian(guardianId);

  return (
    <ConfirmDialog
      title={t('guardianship.settings.resignTitle')}
      description={t('guardianship.settings.resignBody', { owner })}
      confirmLabel={t('guardianship.settings.resignConfirm')}
      pending={resign.isPending}
      error={resign.error}
      onClose={onClose}
      onConfirm={() => resign.mutate(undefined, { onSuccess: onResigned })}
    />
  );
}
