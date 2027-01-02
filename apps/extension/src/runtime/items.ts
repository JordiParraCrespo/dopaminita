import type { LockResponseDto } from '@dopaminita/api-client';
import { z } from 'zod';
import { defineItem } from './storage';

/**
 * Everything the extension keeps, and who writes it. Only the service worker
 * writes here: a page that changed something tells it to look again.
 */

/** The lock as the server last told it, and when by this computer's clock. */
export interface Snapshot {
  readonly readAt: number;
  readonly lock: LockResponseDto;
}

/** What has to hold for a stored lock to be read by this build. */
const lockShape = z.object({
  ownerId: z.string(),
  now: z.string(),
  lock: z.object({ isOn: z.boolean() }),
  blocks: z.array(z.object({ id: z.string(), domains: z.array(z.string()) })),
  guardians: z.array(z.object({ id: z.string() })),
  devices: z.array(z.object({ id: z.string() })),
});

/** What keeps the sites asleep while the server cannot be asked, or nobody is signed in. */
export const snapshotItem = defineItem<Snapshot | null>({
  area: 'local',
  key: 'lock',
  schema: z
    .object({
      readAt: z.number(),
      lock: z.custom<LockResponseDto>((value) => lockShape.safeParse(value).success),
    })
    .nullable(),
  fallback: null,
});

/** This Chrome, as the owner's list of devices knows it. */
export const deviceItem = defineItem({
  area: 'local',
  key: 'device',
  schema: z
    .object({
      ownerId: z.string(),
      id: z.string(),
      protection: z.enum(['on', 'off']),
      version: z.string(),
      seenAt: z.number(),
    })
    .nullable(),
  fallback: null,
});

/** Made up once, so that signing in again is the same device. */
export const installIdItem = defineItem({
  area: 'local',
  key: 'install-id',
  schema: z.string(),
  fallback: '',
});

/** The answers that were already told in a notification. */
export const toldItem = defineItem<readonly string[]>({
  area: 'local',
  key: 'told',
  schema: z.array(z.string()),
  fallback: [],
});
