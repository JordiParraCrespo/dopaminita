import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@dopaminita/design-system-web';
import type { GuardianEntity } from '@dopaminita/frontend-consumer';
import { useUpdateGuardian } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { GuardianForm } from '@/features/locks/forms/guardian-form';

export function EditGuardianDialog({
  guardian: { id, name, character },
  onClose,
}: {
  guardian: GuardianEntity;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const update = useUpdateGuardian();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('lock.guardians.form.editTitle', { name })}</DialogTitle>
          <DialogDescription>{t('lock.guardians.form.editDescription')}</DialogDescription>
        </DialogHeader>
        <GuardianForm
          isNew={false}
          values={{ name, character, locale: 'en' }}
          isPending={update.isPending}
          problem={update.error && resolveError(update.error).message}
          onSubmit={(values) =>
            update.mutate(
              { id, name: values.name, character: values.character },
              { onSuccess: onClose },
            )
          }
        />
      </DialogContent>
    </Dialog>
  );
}
