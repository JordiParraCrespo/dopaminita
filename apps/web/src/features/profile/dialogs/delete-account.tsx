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
} from '@dopaminita/design-system-web';
import { useDeleteAccount, useMyProfile } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { DeleteAccountForm } from '@/features/profile/forms/delete-account-form';
import { useSignOut } from '@/features/profile/hooks/use-sign-out';

const FORM = 'delete-account';

/** The last thing anyone does here, so it says what goes and asks for proof. */
export function DeleteAccountDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const { data: profile } = useMyProfile();
  const { signOut } = useSignOut();
  // On the hook: the account is gone even if the dialog was closed meanwhile.
  const deletion = useDeleteAccount({ onSuccess: signOut });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('settings.account.deleteTitle')}</DialogTitle>
          <DialogDescription>{t('settings.account.deleteBody')}</DialogDescription>
        </DialogHeader>
        <DeleteAccountForm
          id={FORM}
          hasPassword={profile?.hasPassword ?? true}
          isPending={deletion.isPending}
          onSubmit={(password) => deletion.mutate({ password })}
        />
        {deletion.error ? (
          <Alert variant="destructive">
            <AlertDescription>{resolveError(deletion.error).message}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form={FORM} variant="destructive" disabled={deletion.isPending}>
            {t('settings.account.deleteConfirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
