import { z } from 'zod';
import { GUARDIAN_CHARACTERS } from '../constants/lock';
import { LOCALES } from './profile.schema';

const guardianName = z.string().trim().min(1).max(40);

export const inviteGuardianSchema = z.object({
  name: guardianName,
  character: z.enum(GUARDIAN_CHARACTERS),
  locale: z.enum(LOCALES).default('en'),
});

export const updateGuardianSchema = z.object({
  name: guardianName.optional(),
  character: z.enum(GUARDIAN_CHARACTERS).optional(),
});

/** 256 bits in base64url. A chat can cut a long link short, and this is how that shows. */
const inviteToken = z.base64url().length(43);

export const previewInviteSchema = z.object({ token: inviteToken });

export const acceptInviteSchema = z.object({
  token: inviteToken,
  locale: z.enum(LOCALES),
});

export const emailNewLinkSchema = z.object({ guardianId: z.uuid() });

/** What a guardian decides about themselves. The address is theirs alone to give. */
export const updateGuardianSelfSchema = z.object({
  locale: z.enum(LOCALES).optional(),
  email: z.email().max(254).nullable().optional(),
});

export const handOffSchema = z.object({ code: z.string().min(20).max(400) });

/**
 * Whose servers a browser may name for its notifications: Chrome's, Firefox's,
 * Safari's and Edge's. The API posts to the address it is given, so an address
 * anywhere else would let a page point it at whatever it likes.
 */
const PUSH_SERVICES = [
  'googleapis.com',
  'google.com',
  'push.services.mozilla.com',
  'push.apple.com',
  'notify.windows.com',
];

function isPushService(endpoint: string): boolean {
  const { hostname, port } = new URL(endpoint);
  return !port && PUSH_SERVICES.some((name) => hostname.endsWith(`.${name}`));
}

/** What `PushSubscription.toJSON()` answers in the browser. */
export const pushSubscriptionSchema = z.object({
  endpoint: z
    .url({ protocol: /^https$/ })
    .max(2048)
    .refine((endpoint) => URL.canParse(endpoint) && isPushService(endpoint), 'Not a push service'),
  keys: z.object({
    p256dh: z.string().min(20).max(200),
    auth: z.string().min(10).max(100),
  }),
});

export const declineRequestSchema = z.object({
  /** One of `DECLINE_REPLIES`, or a few words of the guardian's own. */
  message: z.string().trim().max(140).default(''),
});

export type InviteGuardianInput = z.infer<typeof inviteGuardianSchema>;
export type UpdateGuardianInput = z.infer<typeof updateGuardianSchema>;
export type UpdateGuardianSelfInput = z.infer<typeof updateGuardianSelfSchema>;
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;
