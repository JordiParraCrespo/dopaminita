import type { LockEntity } from '@dopaminita/frontend-consumer';
import type { LockWords, Mood } from '@dopaminita/frontend-web';
import type { TFunction } from 'i18next';

/** What Dopaminita is up to, which is what the lock is. */
export function lockMood(
  lock: LockEntity,
  now: Date,
  t: TFunction,
  words: LockWords,
): { mood: Mood; status: string } {
  if (!lock.isOn) return { mood: 'ask', status: t('lock.status.setup') };
  if (lock.request?.isWaiting) {
    const hasPin = lock.request.pins(now).length > 0;
    return { mood: 'wait', status: t(hasPin ? 'lock.status.pin' : 'lock.status.waiting') };
  }
  if (lock.isLoose(now)) return { mood: 'open', status: t('lock.status.change') };
  const open = lock.openBlocks(now);
  if (open.length > 0) {
    const things = words.all(open.map(({ name }) => name));
    return { mood: 'open', status: t('lock.status.open', { things }) };
  }
  return { mood: 'guard', status: t('lock.status.guard') };
}
