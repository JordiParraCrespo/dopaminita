import { Alert, AlertDescription, Button, Card, cn } from '@dopaminita/design-system-web';
import { useHandOverKeys, useLock } from '@dopaminita/frontend-consumer/react';
import { OpenCountdown, useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';

/** The while a guardian gave to change the rules. Nothing outside of it. */
export function RulesWindow({ className }: { className?: string }) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const { data: lock } = useLock();
  const now = useLockNow(lock);
  const handOver = useHandOverKeys();

  if (!lock?.isOn || !lock.changesUntil || lock.changesUntil <= now) return null;

  return (
    <Card size="lg" className={cn('w-full', className)}>
      <OpenCountdown
        title={t('lock.open.rulesTitle')}
        label={t('lock.open.rulesLeft')}
        until={lock.changesUntil}
        now={now}
      >
        <Button
          type="button"
          variant="blue"
          disabled={handOver.isPending}
          onClick={() => handOver.mutate()}
        >
          {t('lock.open.rulesDone')}
        </Button>
      </OpenCountdown>
      {handOver.error ? (
        <Alert variant="destructive">
          <AlertDescription>
            {resolveError(handOver.error, t('common.error')).message}
          </AlertDescription>
        </Alert>
      ) : null}
    </Card>
  );
}
