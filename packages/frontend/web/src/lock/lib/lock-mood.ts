import type { TFunction } from 'i18next';
import type { Mood } from '../../mascot';
import type { LockWords } from './lock-words';

/** As much of a lock as it takes to know what Dopaminita is up to. */
export interface MoodSource {
  readonly isOn: boolean;
  readonly request: { readonly isWaiting: boolean; pins(now: Date): readonly unknown[] } | null;
  isLoose(now: Date): boolean;
  openBlocks(now: Date): readonly { readonly name: string }[];
}

/** What Dopaminita is up to, which is what the lock is. */
export function lockMood(
  lock: MoodSource,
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
