import {
  Alert,
  AlertDescription,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@dopaminita/design-system-web';
import type { GuardianEntity } from '@dopaminita/frontend-consumer';
import { useRenewInvite } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage, useLockWords } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { InviteShare } from '@/features/locks/components/invite-share';

/**
 * A fresh link for somebody already on the list: the invitation ran out or was
 * lost, or they changed phones. The one they had stops working, so it is made
 * on a button and not by opening this.
 */
export function NewLinkDialog({
  guardian: { id, name, hasJoined },
  onClose,
}: {
  guardian: GuardianEntity;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const resolveError = useErrorMessage();
  const renew = useRenewInvite();
  const link = renew.data;
  const body = hasJoined ? 'lock.guardians.link.newBody' : 'lock.guardians.link.body';

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('lock.guardians.link.newTitle', { name })}</DialogTitle>
          <DialogDescription>
            {link
              ? t(body, { date: words.day(link.expiresAt) })
              : t('lock.guardians.link.renewBody')}
          </DialogDescription>
        </DialogHeader>
        {link ? (
          <InviteShare
            url={link.url}
            message={t(
              hasJoined ? 'lock.guardians.link.newMessage' : 'lock.guardians.link.message',
              { url: link.url },
            )}
            onDone={onClose}
          />
        ) : (
          <>
            {renew.error ? (
              <Alert variant="destructive">
                <AlertDescription>{resolveError(renew.error).message}</AlertDescription>
              </Alert>
            ) : null}
            <Button
              type="button"
              variant="blue"
              size="lg"
              disabled={renew.isPending}
              onClick={() => renew.mutate(id)}
            >
              {t('lock.guardians.form.submit')}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
