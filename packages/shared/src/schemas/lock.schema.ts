import { z } from 'zod';
import {
  BLOCK_SERVICES,
  DEVICE_KINDS,
  DEVICE_PROTECTIONS,
  LOCK_LIMITS,
  OPEN_MINUTES,
  REQUEST_KINDS,
  REQUEST_SOURCES,
} from '../constants/lock';
import { toDomainName } from './domain-name';

const name = (max: number) => z.string().trim().min(1).max(max);

/** One site, kept as its bare name whatever was typed. */
export const domainSchema = z.string().transform((value, context) => {
  const domain = toDomainName(value);
  if (domain) return domain;
  context.addIssue({ code: 'custom', message: 'Not a site' });
  return z.NEVER;
});

const domains = z
  .array(domainSchema)
  .max(LOCK_LIMITS.MAX_DOMAINS_PER_BLOCK)
  .transform((list) => [...new Set(list)]);

export const createBlockSchema = z.object({
  name: name(60),
  service: z.enum(BLOCK_SERVICES),
  /** Left out for a known service, which brings its own. */
  domains: domains.optional(),
});

export const updateBlockSchema = z.object({
  name: name(60).optional(),
  domains: domains.optional(),
  /** Set by the iPhone app, the only one that knows which apps were chosen. */
  onPhone: z.boolean().optional(),
});

export const createRequestSchema = z
  .object({
    kind: z.enum(REQUEST_KINDS),
    blockIds: z.array(z.uuid()).max(LOCK_LIMITS.MAX_BLOCKS).default([]),
    minutes: z.literal(OPEN_MINUTES).default(15),
    reason: z.string().trim().max(280).default(''),
    source: z.enum(REQUEST_SOURCES),
  })
  .refine((request) => request.kind === 'change' || request.blockIds.length > 0, {
    path: ['blockIds'],
    message: 'Nothing to open',
  });

export const openRequestSchema = z.object({
  /** Left out once the request may open on its own. */
  pin: z
    .string()
    .regex(new RegExp(`^\\d{${LOCK_LIMITS.PIN_LENGTH}}$`))
    .optional(),
});

export const registerDeviceSchema = z.object({
  kind: z.enum(DEVICE_KINDS),
  name: name(60),
  /** Made up once by the device and kept, so a reinstall is a new device and a sign-in is not. */
  installId: z.uuid(),
  protection: z.enum(DEVICE_PROTECTIONS),
  version: z.string().trim().max(20).default(''),
});

export const checkInDeviceSchema = z.object({
  protection: z.enum(DEVICE_PROTECTIONS),
  version: z.string().trim().max(20).default(''),
});

export const goodbyeSchema = z.object({ token: z.string().min(20).max(200) });

export type CreateBlockInput = z.infer<typeof createBlockSchema>;
export type UpdateBlockInput = z.infer<typeof updateBlockSchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type OpenRequestInput = z.infer<typeof openRequestSchema>;
export type RegisterDeviceInput = z.infer<typeof registerDeviceSchema>;
export type CheckInDeviceInput = z.infer<typeof checkInDeviceSchema>;
