/**
 * Query keys of the signed-in user's own preferences. Here rather than beside
 * the hooks in `user-settings.queries.ts` for the same reason as `authKeys`
 * below: `persistence.ts` reads it at module load.
 */
export const userSettingsKeys = {
  all: ['userSettings'] as const,
  me: () => [...userSettingsKeys.all, 'me'] as const,
};

/**
 * Query key factory for the `auth` feature. Defined here rather than in
 * `auth.queries.ts` because `persistence.ts` needs it at module load, and
 * `auth.queries.ts` imports `persistence.ts`: keeping it here breaks the cycle.
 * Every key is derived from `all`, so one call clears them all.
 */
export const authKeys = {
  all: ['auth'] as const,
  session: () => [...authKeys.all, 'session'] as const,
};
