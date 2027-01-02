import { useLock } from '@dopaminita/frontend-consumer/react';
import { MascotBadge, useLockWords } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';
import { lockMood } from '@/features/locks/lib/lock-mood';

/** Dopaminita over the chat, doing what the lock is doing. */
export function ChatBadge() {
  const { t } = useTranslation();
  const words = useLockWords();
  const { data: lock, isError } = useLock();
  const now = useLockNow(lock);
  const { mood, status } = lock
    ? lockMood(lock, now, t, words)
    : { mood: 'guard' as const, status: null };

  return (
    <MascotBadge
      mood={mood}
      name={t('common.appName')}
      status={isError ? t('lock.status.offline') : status}
    />
  );
}
