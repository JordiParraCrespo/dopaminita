import { useNow } from '@dopaminita/react-hooks';

/** The server's time, each second: a countdown on a clock that is wrong still ends when the lock does. */
export function useLockNow(lock: { readonly clockLag: number } | undefined): Date {
  return new Date(useNow(1000) + (lock?.clockLag ?? 0));
}
