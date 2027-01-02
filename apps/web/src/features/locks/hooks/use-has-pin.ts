import { useLock } from '@dopaminita/frontend-consumer/react';
import { useLockNow } from './use-lock-now';

/** Whether a guardian's PIN is there to be used. */
export function useHasPin(): boolean {
  const { data: lock } = useLock();
  const now = useLockNow(lock);
  return Boolean(lock?.request?.isWaiting && lock.request.pins(now).length > 0);
}
