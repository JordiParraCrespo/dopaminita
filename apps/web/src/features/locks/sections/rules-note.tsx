import { Button, buttonVariants } from '@dopaminita/design-system-web';
import { KeyRound } from '@dopaminita/design-system-web/icons';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AskRulesDialog } from '@/features/locks/dialogs/ask-rules';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';

/** What needs a PIN on this page, and the way to ask for it. Nothing while the rules are open. */
export function RulesNote({ text }: { text: string }) {
  const { t } = useTranslation();
  const { data: lock } = useLock();
  const now = useLockNow(lock);
  const [isAsking, setAsking] = useState(false);

  if (!lock || lock.isLoose(now)) return null;

  return (
    <div className="flex flex-col items-start gap-4 px-1">
      <p className="max-w-prose text-sm leading-normal text-ink-600">{text}</p>
      {lock.request?.isWaiting ? (
        <Link to="/home" className={buttonVariants({ variant: 'secondary' })}>
          {t('lock.rules.waiting')}
        </Link>
      ) : (
        <Button type="button" variant="secondary" onClick={() => setAsking(true)}>
          <KeyRound />
          {t('lock.apps.askRules')}
        </Button>
      )}
      {isAsking ? <AskRulesDialog onClose={() => setAsking(false)} /> : null}
    </div>
  );
}
