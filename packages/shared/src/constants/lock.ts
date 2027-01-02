import type { Locale } from '../schemas/profile.schema';

/** The plush friends a guardian can be. Each has its own pictures in `packages/mascots`. */
export const GUARDIAN_CHARACTERS = [
  'bruna',
  'nil',
  'mar',
  'roc',
  'lua',
  'teo',
  'blai',
  'zoe',
] as const;
export type GuardianCharacter = (typeof GUARDIAN_CHARACTERS)[number];

/** How long a request may open something for. */
export const OPEN_MINUTES = [15, 30, 60] as const;
export type OpenMinutes = (typeof OPEN_MINUTES)[number];

/** What a request asks for: to open blocked things, or to change the rules. */
export const REQUEST_KINDS = ['open', 'change'] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

/** Where a request was made. */
export const REQUEST_SOURCES = ['iphone', 'chrome', 'web'] as const;
export type RequestSource = (typeof REQUEST_SOURCES)[number];

export const REQUEST_STATUSES = ['waiting', 'opened', 'declined', 'cancelled'] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const DEVICE_KINDS = ['iphone', 'chrome'] as const;
export type DeviceKind = (typeof DEVICE_KINDS)[number];

/** Whether a device can block right now, as the device itself reports it. */
export const DEVICE_PROTECTIONS = ['on', 'off'] as const;
export type DeviceProtection = (typeof DEVICE_PROTECTIONS)[number];

export const LOCK_LIMITS = {
  MAX_GUARDIANS: 8,
  MAX_BLOCKS: 30,
  MAX_DOMAINS_PER_BLOCK: 20,
  /** An invitation nobody accepts stops working after this. */
  INVITE_DAYS: 7,
  PIN_LENGTH: 4,
  PIN_MINUTES: 10,
  /** Wrong guesses before every PIN of a request stops working. */
  PIN_ATTEMPTS: 5,
  /** How long the rules stay open once a change was allowed. */
  CHANGE_MINUTES: 15,
  /** A request nobody answered opens without a PIN after this. */
  ALONE_AFTER_HOURS: 24,
  /** The shortest time between two reminders of one request. */
  NUDGE_MINUTES: 10,
  /** A device that says nothing for this long is reported to the guardians. */
  QUIET_AFTER_HOURS: 48,
} as const;

/** What a guardian can answer with one tap when they say no. */
export const DECLINE_REPLIES = ['later', 'breathe', 'walk', 'call'] as const;
export type DeclineReply = (typeof DECLINE_REPLIES)[number];

export interface ServiceDefinition {
  name: string;
  /** The sites that are this service; each covers its subdomains. */
  domains: readonly string[];
}

/** What people usually want out of reach, with the sites that belong to each. */
export const SERVICES = {
  x: { name: 'X', domains: ['x.com', 'twitter.com'] },
  instagram: { name: 'Instagram', domains: ['instagram.com'] },
  tiktok: { name: 'TikTok', domains: ['tiktok.com'] },
  youtube: { name: 'YouTube', domains: ['youtube.com', 'youtu.be'] },
  reddit: { name: 'Reddit', domains: ['reddit.com', 'redd.it'] },
  facebook: { name: 'Facebook', domains: ['facebook.com', 'fb.com'] },
  threads: { name: 'Threads', domains: ['threads.com', 'threads.net'] },
  snapchat: { name: 'Snapchat', domains: ['snapchat.com'] },
  twitch: { name: 'Twitch', domains: ['twitch.tv'] },
  netflix: { name: 'Netflix', domains: ['netflix.com'] },
  linkedin: { name: 'LinkedIn', domains: ['linkedin.com'] },
  pinterest: { name: 'Pinterest', domains: ['pinterest.com', 'pinterest.es', 'pin.it'] },
} as const satisfies Record<string, ServiceDefinition>;
export type ServiceKey = keyof typeof SERVICES;
export const SERVICE_KEYS = Object.keys(SERVICES) as [ServiceKey, ...ServiceKey[]];

/** A block that is none of {@link SERVICES}: the person named it. */
export const CUSTOM_SERVICE = 'custom';
export const BLOCK_SERVICES = [...SERVICE_KEYS, CUSTOM_SERVICE] as const;
export type BlockService = ServiceKey | typeof CUSTOM_SERVICE;

/** What can happen to a lock, as the activity list tells it. */
export const ACTIVITY_TYPES = [
  'request.created',
  'request.nudged',
  'request.approved',
  'request.declined',
  'request.opened',
  'request.opened-alone',
  'request.closed',
  'request.cancelled',
  'lock.on',
  'lock.off',
  'block.added',
  'block.changed',
  'block.removed',
  'guardian.invited',
  'guardian.joined',
  'guardian.left',
  'guardian.removed',
  'device.added',
  'device.on',
  'device.off',
  'device.quiet',
  'device.gone',
] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

/** The language a guardian reads, which is theirs and not the owner's. */
export type GuardianLocale = Locale;
