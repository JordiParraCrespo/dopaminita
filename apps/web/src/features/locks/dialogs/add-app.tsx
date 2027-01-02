import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@dopaminita/design-system-web';
import { Plus } from '@dopaminita/design-system-web/icons';
import { useAddBlock } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage } from '@dopaminita/frontend-web';
import { CUSTOM_SERVICE } from '@dopaminita/shared/constants/lock';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppForm } from '@/features/locks/forms/app-form';
import { AppPicker } from '@/features/locks/sections/app-picker';

/** Puts more things out of reach: the usual ones with a tap, anything else by its sites. */
export function AddAppDialog({
  startsCustom = false,
  onClose,
}: {
  /** Opened from a place that already shows the usual ones. */
  startsCustom?: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const add = useAddBlock();
  const [isCustom, setCustom] = useState(startsCustom);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t(isCustom ? 'lock.apps.customTitle' : 'lock.apps.addTitle')}</DialogTitle>
          <DialogDescription>{t('lock.apps.addDescription')}</DialogDescription>
        </DialogHeader>
        {isCustom ? (
          <AppForm
            values={{ name: '', domains: [] }}
            submitLabel={t('lock.apps.save')}
            isPending={add.isPending}
            problem={add.error && resolveError(add.error).message}
            onSubmit={(values) =>
              add.mutate({ ...values, service: CUSTOM_SERVICE }, { onSuccess: onClose })
            }
          />
        ) : (
          <>
            <AppPicker />
            <Button type="button" variant="secondary" size="lg" onClick={() => setCustom(true)}>
              <Plus />
              {t('lock.apps.custom')}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
