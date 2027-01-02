import { useLock } from '@dopaminita/frontend-consumer/react';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';
import { OpenSpellCard } from '@/features/locks/sections/open-spell-card';

/** What is open, one card for each time of asking. */
export function OpenApps() {
  const { data: lock } = useLock();
  const now = useLockNow(lock);

  return lock
    ?.openSpells(now)
    .map((spell) => <OpenSpellCard key={spell.requestId} spell={spell} now={now} />);
}
