import {
  Alert,
  AlertDescription,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast,
} from '@dopaminita/design-system-web';
import { useDisableTwoFactor } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { TwoFactorPasswordForm } from '@/features/profile/forms/two-factor-password-form';

const FORM = 'disable-two-factor';

/** Turns two-factor off behind the password, and owns that mutation. */
export function DisableTwoFactorDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const disable = useDisableTwoFactor({
    onSuccess: () => toast.success(t('settings.twoFactor.turnedOff')),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('settings.twoFactor.disableTitle')}</DialogTitle>
          <DialogDescription>{t('settings.twoFactor.disableDescription')}</DialogDescription>
        </DialogHeader>
        {disable.error && (
          <Alert variant="destructive">
            <AlertDescription>
              {resolveError(disable.error, t('common.error')).message}
            </AlertDescription>
          </Alert>
        )}
        <TwoFactorPasswordForm
          id={FORM}
          isPending={disable.isPending}
          // On the call, not the hook: a late answer must not close a dialog opened since.
          onSubmit={({ password }) => disable.mutate(password, { onSuccess: onClose })}
        />
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={FORM} variant="destructive" disabled={disable.isPending}>
            {t('settings.twoFactor.disable')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
