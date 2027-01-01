import { profileKeys } from './profile.queries';

/**
 * Consumer features that never reach the persisted query cache: a profile is
 * not a thing to leave in a browser's storage. A consumer app passes this to
 * `createQueryPersistOptions`.
 */
export const CONSUMER_NON_PERSISTED_FEATURES: readonly string[] = [profileKeys.all[0]];
