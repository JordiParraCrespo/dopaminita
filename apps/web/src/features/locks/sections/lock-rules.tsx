import { Button, buttonVariants } from '@dopaminita/design-system-web';
import { useLock } from '@dopaminita/frontend-consumer/react';
import {
  LoadFailed,
  RowControl,
  RowMeta,
  SectionCard,
  SectionHead,
  SectionRow,
  useLockWords,
} from '@dopaminita/frontend-web';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ListSkeleton } from '@/features/locks/components/list-skeleton';
import { TurnOffDialog } from '@/features/locks/dialogs/turn-off';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';
import { RulesNote } from '@/features/locks/sections/rules-note';
import { RulesWindow } from '@/features/locks/sections/rules-window';

/** Settings of the lock itself: whether it is on, and the way to turn it off. */
export function LockRulesSection() {
  const { t } = useTranslation();
  const words = useLockWords();
  const { data: lock, error, isPending, isFetching, refetch } = useLock();
  const now = useLockNow(lock);
  const [isLeaving, setLeaving] = useState(false);

  if (isPending) return <ListSkeleton />;
  if (!lock) return <LoadFailed error={error} isRetrying={isFetching} onRetry={refetch} />;

  const isLocked = !lock.isLoose(now);

  return (
    <>
      <SectionHead
        title={t('settings.sections.lock')}
        sub={
          lock.isOn && lock.lockedAt
            ? t('lock.rules.lockedBody', { date: words.day(lock.lockedAt) })
            : t('lock.rules.offBody')
        }
      />
      <div className="flex flex-col gap-6">
        <RulesWindow />
        {lock.isOn ? (
          <SectionCard>
            <SectionRow className="flex-wrap">
              <RowMeta
                name={t('lock.rules.turnOff')}
                description={t('lock.rules.turnOffHint')}
                className="basis-48"
              />
              <RowControl>
                <Button
                  type="button"
                  variant="destructive"
                  disabled={isLocked}
                  onClick={() => setLeaving(true)}
                >
                  {t('lock.rules.turnOffShort')}
                </Button>
              </RowControl>
            </SectionRow>
          </SectionCard>
        ) : (
          <Link to="/home" className={buttonVariants({ variant: 'blue', className: 'self-start' })}>
            {t('lock.rules.finishSetup')}
          </Link>
        )}
        <RulesNote text={t('lock.rules.lockedHint')} />
      </div>
      {isLeaving ? <TurnOffDialog onClose={() => setLeaving(false)} /> : null}
    </>
  );
}
