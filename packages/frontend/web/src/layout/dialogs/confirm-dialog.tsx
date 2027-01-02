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
import { useErrorMessage } from '@dopaminita/frontend-core/react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Asks before something that cannot be taken back with one tap. A failure stays
 * in the dialog: that is where the person still is.
 */
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  tone = 'destructive',
  pending,
  error,
  onClose,
  onConfirm,
  children,
}: {
  title: string;
  description: ReactNode;
  /** Names the deed, where "Confirm" would not. */
  confirmLabel?: string;
  tone?: 'destructive' | 'blue';
  pending: boolean;
  error: Error | null;
  onClose: () => void;
  onConfirm: () => void;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {error ? (
          <Alert variant="destructive">
            <AlertDescription>{resolveError(error, t('common.error')).message}</AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="button" variant={tone} disabled={pending} onClick={onConfirm}>
            {confirmLabel ?? t('common.confirm')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
