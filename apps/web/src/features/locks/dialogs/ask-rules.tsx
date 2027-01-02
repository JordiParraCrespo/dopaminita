import { Field, FieldLabel, Input } from '@dopaminita/design-system-web';
import { useAskGuardians } from '@dopaminita/frontend-consumer/react';
import { ConfirmDialog, useLockWords } from '@dopaminita/frontend-web';
import { LOCK_LIMITS } from '@dopaminita/shared/constants/lock';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Asks the guardians for a while to loosen the rules, and goes where their answer arrives. */
export function AskRulesDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const words = useLockWords();
  const navigate = useNavigate();
  const ask = useAskGuardians();
  const [reason, setReason] = useState('');

  return (
    <ConfirmDialog
      tone="blue"
      title={t('lock.apps.askRules')}
      description={t('lock.ask.rulesNote', { time: words.span(LOCK_LIMITS.CHANGE_MINUTES) })}
      confirmLabel={t('lock.ask.send')}
      pending={ask.isPending || ask.isSuccess}
      error={ask.error}
      onClose={onClose}
      onConfirm={() =>
        ask.mutate(
          { kind: 'change', reason, source: 'web' },
          { onSuccess: () => navigate({ to: '/home' }) },
        )
      }
    >
      <Field>
        <FieldLabel htmlFor="rules-reason">{t('lock.ask.why')}</FieldLabel>
        <Input
          id="rules-reason"
          value={reason}
          maxLength={280}
          placeholder={t('lock.ask.whyPlaceholder')}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
    </ConfirmDialog>
  );
}
