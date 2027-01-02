import type { LockEntity } from '@dopaminita/frontend-consumer';
import { useNow } from '@dopaminita/react-hooks';

/** The server's time, each second: a countdown on a clock that is wrong still ends when the lock does. */
export function useLockNow(lock: Pick<LockEntity, 'clockLag'> | undefined): Date {
  return new Date(useNow(1000) + (lock?.clockLag ?? 0));
}
