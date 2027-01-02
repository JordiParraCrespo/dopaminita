import { registerAs } from '@nestjs/config';
import { z } from 'zod';
import { parseEnv } from './env';

/**
 * The key pair browsers check a notification against. Optional: without one,
 * guardians are told by email when they left an address, or by whoever asks.
 */
const schema = z
  .object({
    publicKey: z.string().optional(),
    privateKey: z.string().optional(),
    subject: z
      .string()
      .regex(/^(mailto:|https:\/\/)/)
      .optional(),
  })
  .refine(({ publicKey, privateKey }) => Boolean(publicKey) === Boolean(privateKey), {
    path: ['privateKey'],
    message: 'VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY come as a pair',
  });

export const pushConfig = registerAs('push', () =>
  parseEnv('push', schema, {
    publicKey: 'VAPID_PUBLIC_KEY',
    privateKey: 'VAPID_PRIVATE_KEY',
    subject: 'VAPID_SUBJECT',
  }),
);
