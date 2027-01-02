import { lockMood, MascotBadge, useLockWords } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { useOwnLock } from '@/features/locks/hooks/use-own-lock';

/** Dopaminita, doing what the lock is doing. */
export function LockBadge() {
  const { t } = useTranslation();
  const words = useLockWords();
  const { lock, now, error } = useOwnLock();
  const { mood, status } = lock
    ? lockMood(lock, now, t, words)
    : { mood: 'idle' as const, status: null };

  return (
    <MascotBadge
      mood={mood}
      name={t('common.appName')}
      status={error ? t('lock.status.offline') : status}
    />
  );
}
