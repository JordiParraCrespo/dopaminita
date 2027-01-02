import { inferAdditionalFields, twoFactorClient } from 'better-auth/client/plugins';
import { userAdditionalFields } from './user-fields';

/**
 * The client plugins both browser apps share, mirroring the server's
 * (`apps/api/src/auth/infrastructure/better-auth.config.ts`).
 *
 * A factory rather than an array, so that each app gets fresh instances. The
 * return type is inferred on purpose, and this entry ships as TypeScript (see
 * the package's README), so Better Auth's types reach each `createAuthClient`.
 */
export function sharedClientPlugins() {
  return [
    // Mirror the server's `user.additionalFields` so session/user types match.
    inferAdditionalFields({ user: userAdditionalFields }),
    // Two-factor sign-in and enrolment under `authClient.twoFactor.*`. No
    // redirect option: a sign-in that owes a code answers
    // `{ twoFactorRedirect: true }`, and each app's `signIn` turns that into a
    // `TwoFactorRequiredError` its login screen answers with the code step.
    twoFactorClient(),
  ] as const;
}

export type {
  AuthSession,
  AuthSessionUser,
} from './session';
export { toAuthSession } from './session';
export { consumeSessionPreload } from './session-preload';
export { type AuthErrorResult, AuthRequestError, unwrap } from './unwrap';
export { userAdditionalFields } from './user-fields';
