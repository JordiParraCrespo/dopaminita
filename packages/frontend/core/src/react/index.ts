// The sign-in challenge's error, here as well as at the root, for the web
// apps: their critical path imports this entry, and the root's would pull the
// whole kernel's module graph along with it.
export { isTwoFactorRequired, TwoFactorRequiredError } from '../modules/auth/auth.errors';
export {
  analyticsKeys,
  type CaptureEventVariables,
  type CapturePageViewVariables,
  useAnalytics,
  useCaptureEvent,
  useCaptureOnMount,
  useCapturePageView,
  usePageView,
} from './analytics.queries';
export {
  authKeys,
  type SocialLoginVariables,
  useChangePassword,
  useForgotPassword,
  useLogin,
  useLogout,
  useResetPassword,
  useSessionRestore,
  useSocialLogin,
  useSocialProviders,
  useVerifyTwoFactor,
} from './auth.queries';
export {
  capabilitiesKeys,
  useDeploymentCapabilities,
} from './capabilities.queries';
export { DopaminitaProvider, useDopaminitaApp } from './context';
export { type EntityQueryOptions, useEntityQuery } from './entity-query';
export { type ResolvedErrorMessage, useErrorMessage } from './error-message';
export { useAuthState } from './hooks';
export { useLocale } from './locale';
export {
  type HookMutationOptions,
  withCacheOnSuccess,
} from './mutations';
export {
  cacheOwnerKey,
  createQueryPersistOptions,
  defaultQueryClientOptions,
  KERNEL_NON_PERSISTED_FEATURES,
  QUERY_PERSIST_GC_TIME,
  QUERY_PERSIST_MAX_AGE,
  type QueryPersistConfig,
  reconcileCacheOwner,
  shouldDehydrateQuery,
} from './persistence';
export { useRefetchOnReturn } from './refetch-on-return';
export { useSessionEnd } from './session-end';
export { shareEntities } from './share-entities';
export { useSteadyError } from './steady-error';
export { userSettingsKeys, useUpdateUserSettings, useUserSettings } from './user-settings.queries';
