import { useHandOverKeys, useLock } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog, PlushFace, useLockWords } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';

/** The one step that cannot be taken back alone, so it says what it means and who it gives power to. */
export function HandOverDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const words = useLockWords();
  const { data: lock } = useLock();
  const handOver = useHandOverKeys();
  const holders = lock?.holders ?? [];

  return (
    <ConfirmDialog
      tone="blue"
      title={t('lock.setup.handOverTitle')}
      description={t('lock.setup.handOverBody', {
        count: holders.length,
        names: words.all(holders.map(({ name }) => name)),
      })}
      confirmLabel={t('lock.setup.handOverConfirm')}
      pending={handOver.isPending}
      error={handOver.error}
      onClose={onClose}
      onConfirm={() => handOver.mutate(undefined, { onSuccess: onClose })}
    >
      <div className="flex -space-x-2">
        {holders.map(({ id, character }) => (
          <PlushFace key={id} character={character} className="size-14 ring-2 ring-popover" />
        ))}
      </div>
      <p className="text-sm leading-normal text-ink-600">{t('lock.setup.handOverAlone')}</p>
    </ConfirmDialog>
  );
}
