import { toLock } from '@dopaminita/frontend-consumer';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { useAuthState } from '@dopaminita/frontend-core/react';
import { useLockNow } from '@dopaminita/frontend-web';
import { useSyncExternalStore } from 'react';
import { snapshotItem } from '@/runtime/items';
import { storeOf } from '@/runtime/storage';

const kept = storeOf(snapshotItem);

/**
 * The lock of this Chrome. At once, and also while nobody is signed in, it is
 * what the worker keeps; then it is what the server says.
 */
export function useOwnLock() {
  const { isAuthenticated } = useAuthState();
  const snapshot = useSyncExternalStore(kept.subscribe, kept.getSnapshot);
  const keptLock = snapshot ? toLock(snapshot.lock, snapshot.readAt) : undefined;
  const { data, error, isFetching, isPlaceholderData, refetch } = useLock({
    enabled: isAuthenticated,
    placeholderData: keptLock,
  });
  const lock = data ?? keptLock;
  const now = useLockNow(lock);

  return {
    lock,
    now,
    error,
    isFetching,
    refetch,
    /** Nobody is signed in and the worker keeps nothing, so nothing is shut here. */
    isFree: !isAuthenticated && snapshot === null,
    /** Somebody else signed in. This Chrome stays with the guardians it has. */
    isAnothers:
      keptLock !== undefined &&
      data !== undefined &&
      !isPlaceholderData &&
      data.ownerId !== keptLock.ownerId &&
      !keptLock.isLoose(now),
  };
}
