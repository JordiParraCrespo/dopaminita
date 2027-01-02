import { guardianshipKeys } from './guardianship.queries';
import { locksKeys } from './locks.queries';
import { profileKeys } from './profile.queries';

/**
 * Consumer features that never reach the persisted query cache: a profile is
 * not a thing to leave in a browser's storage, and a lock restored from
 * yesterday would say open what is shut. A consumer app passes this to
 * `createQueryPersistOptions`.
 */
export const CONSUMER_NON_PERSISTED_FEATURES: readonly string[] = [
  guardianshipKeys.all[0],
  locksKeys.all[0],
  profileKeys.all[0],
];
