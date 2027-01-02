import type { inviteGuardianSchema } from '@dopaminita/shared/schemas/guardian';
import type { createBlockSchema, createRequestSchema } from '@dopaminita/shared/schemas/lock';
import type { z } from 'zod';

/** What a screen hands over, before the schema cleans it. */
export type NewBlock = z.input<typeof createBlockSchema>;
export type NewGuardian = z.input<typeof inviteGuardianSchema>;
export type NewRequest = z.input<typeof createRequestSchema>;

/** A link that makes whoever opens it a guardian. It works once. */
export interface InviteLink {
  readonly guardianId: string;
  readonly url: string;
  readonly expiresAt: Date;
}

export interface RegisteredDevice {
  readonly id: string;
  /** Lets the page that Chrome opens after an uninstall say which device it was. */
  readonly goodbyeToken: string;
}
