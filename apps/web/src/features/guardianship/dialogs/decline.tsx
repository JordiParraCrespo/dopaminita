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
  Field,
  FieldLabel,
  Input,
} from '@dopaminita/design-system-web';
import { useDeclineRequest } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage } from '@dopaminita/frontend-web';
import { DECLINE_REPLIES } from '@dopaminita/shared/constants/lock';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/** A no, with something kind to go with it: a tap, a few words, or nothing at all. */
export function DeclineDialog({
  guardianId,
  requestId,
  owner,
  onClose,
}: {
  guardianId: string;
  requestId: string;
  owner: string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const decline = useDeclineRequest(guardianId);
  const [words, setWords] = useState('');
  const say = (message: string) =>
    decline.mutate({ requestId, message: message.trim() }, { onSuccess: onClose });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('guardianship.decline.title', { owner })}</DialogTitle>
          <DialogDescription>{t('guardianship.decline.description')}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap gap-2">
          {DECLINE_REPLIES.map((reply) => (
            <Button
              key={reply}
              type="button"
              variant="secondary"
              disabled={decline.isPending}
              onClick={() => say(reply)}
            >
              {t(`guardianship.replies.${reply}`)}
            </Button>
          ))}
        </div>
        <form
          id="decline-words"
          onSubmit={(event) => {
            event.preventDefault();
            say(words);
          }}
        >
          <Field>
            <FieldLabel htmlFor="decline-message">{t('guardianship.decline.custom')}</FieldLabel>
            <Input
              id="decline-message"
              value={words}
              maxLength={140}
              enterKeyHint="send"
              placeholder={t('guardianship.decline.customPlaceholder')}
              onChange={(event) => setWords(event.target.value)}
            />
          </Field>
        </form>
        {decline.error ? (
          <Alert variant="destructive">
            <AlertDescription>
              {resolveError(decline.error, t('common.error')).message}
            </AlertDescription>
          </Alert>
        ) : null}
        <DialogFooter>
          <Button type="submit" form="decline-words" variant="blue" disabled={decline.isPending}>
            {t(words.trim() ? 'guardianship.decline.send' : 'guardianship.decline.justNo')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
