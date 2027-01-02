import { Card, IconButton } from '@dopaminita/design-system-web';
import { KeyRound, X } from '@dopaminita/design-system-web/icons';
import { useAskGuardians, useLock } from '@dopaminita/frontend-consumer/react';
import { AskForm, useErrorMessage } from '@dopaminita/frontend-web';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';

/**
 * Where the chat is written: a quiet line that becomes the question. It is gone
 * while there is nobody to ask, and while the last question has no answer.
 */
export function Ask() {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const { data: lock } = useLock();
  const now = useLockNow(lock);
  const ask = useAskGuardians();
  const [isWriting, setWriting] = useState(false);

  if (!lock?.isOn || lock.request?.isWaiting) return null;

  const locked = lock.blocks.filter((block) => !block.isOpen(now));
  const canAskForRules = !lock.isLoose(now);
  if (locked.length === 0 && !canAskForRules) {
    return (
      <p className="flex h-14 items-center justify-center text-base text-ink-400">
        {t('lock.ask.nothingLocked')}
      </p>
    );
  }

  if (!isWriting) {
    return (
      <button
        type="button"
        onClick={() => setWriting(true)}
        className="flex h-14 w-full items-center gap-3 rounded-full bg-secondary px-5 text-left text-md text-ink-600 transition-colors hover:bg-accent"
      >
        <KeyRound className="size-5" aria-hidden="true" />
        {t('lock.ask.button')}
      </button>
    );
  }

  return (
    <Card size="lg">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink-900">{t('lock.ask.button')}</h2>
        <IconButton
          type="button"
          size="sm"
          aria-label={t('common.cancel')}
          onClick={() => setWriting(false)}
        >
          <X />
        </IconButton>
      </div>
      <AskForm
        things={locked}
        canAskForRules={canAskForRules}
        isPending={ask.isPending}
        problem={ask.error && resolveError(ask.error, t('common.error')).message}
        onAsk={(values) =>
          ask.mutate({ ...values, source: 'web' }, { onSuccess: () => setWriting(false) })
        }
      />
    </Card>
  );
}
