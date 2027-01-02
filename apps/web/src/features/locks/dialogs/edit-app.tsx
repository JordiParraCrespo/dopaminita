import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@dopaminita/design-system-web';
import type { BlockEntity } from '@dopaminita/frontend-consumer';
import { useUpdateBlock } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { AppForm } from '@/features/locks/forms/app-form';

export function EditAppDialog({ block, onClose }: { block: BlockEntity; onClose: () => void }) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const update = useUpdateBlock();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('lock.apps.editTitle', { name: block.name })}</DialogTitle>
          <DialogDescription>{t('lock.apps.editDescription')}</DialogDescription>
        </DialogHeader>
        <AppForm
          values={{ name: block.name, domains: [...block.domains] }}
          submitLabel={t('lock.apps.saveChanges')}
          isPending={update.isPending}
          problem={update.error && resolveError(update.error).message}
          onSubmit={(values) => update.mutate({ id: block.id, ...values }, { onSuccess: onClose })}
        />
      </DialogContent>
    </Dialog>
  );
}
