import { z } from 'zod';
import { changePasswordSchema } from './auth.schema';

/**
 * The caller's own account: the profile fields they may edit themselves.
 *
 * Identity (email, password, OAuth links) stays owned by Better Auth and is not
 * expressed here — the profile screen shows the email read-only on purpose.
 *
 * Schemas state the constraint only, never a message: an explicit string would
 * pin every consumer to English (see `.agents/rules/forms.md`).
 */

/** How the workspace is painted. `system` follows the OS setting. */
export const THEMES = ['light', 'dark', 'system'] as const;
export type Theme = (typeof THEMES)[number];

/** Locales the workspace is translated into (mirrors `packages/translations`). */
export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

/**
 * Editable profile fields. Every field is optional — the screen saves the whole
 * card, but a client may patch a single one. `phone` and `jobTitle` accept
 * `null` to clear them; omitting a field leaves it untouched.
 */
export const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(100).optional(),
  // May be empty: someone who signed up under one word has no last name.
  lastName: z.string().trim().max(100).optional(),
  phone: z.string().min(1).max(32).nullable().optional(),
  jobTitle: z.string().min(1).max(120).nullable().optional(),
});

/**
 * Changing your own password.
 *
 * `revokeOtherSessions` defaults to `true`: the usual reason to change a
 * password is that the old one may be known to someone else, and leaving their
 * session alive would make the change pointless. A client can opt out
 * explicitly when it knows better.
 */
export const changeOwnPasswordSchema = changePasswordSchema.extend({
  revokeOtherSessions: z.boolean().optional().default(true),
});

/** Deleting your own account. An account that signs in with Google alone has no password to give. */
export const deleteAccountSchema = z.object({
  password: z.string().min(1).max(128).optional(),
});

/**
 * Preferences are replaced wholesale (`PUT`) rather than patched: the settings
 * pane always holds every value, and a full replace means a client can never
 * half-apply a change it read before someone else's write landed.
 */
export const updateUserSettingsSchema = z.object({
  theme: z.enum(THEMES),
  locale: z.enum(LOCALES),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
export type UpdateUserSettingsDto = z.infer<typeof updateUserSettingsSchema>;
export type ChangeOwnPasswordDto = z.infer<typeof changeOwnPasswordSchema>;
export type DeleteAccountDto = z.infer<typeof deleteAccountSchema>;

/**
 * The preferences a user has before they ever open the settings pane. The API
 * answers with these when no row exists yet, so a fresh account and a saved one
 * are indistinguishable to a client.
 */
export const DEFAULT_USER_SETTINGS: UpdateUserSettingsDto = {
  theme: 'system',
  locale: 'en',
};
