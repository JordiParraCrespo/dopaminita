import type { DefaultJobOptions } from 'bullmq';

/**
 * A job is over once it was done or given up. It names people, who may delete
 * their account a minute later, and the log says what went wrong.
 */
const KEEPS_NOTHING = { removeOnComplete: true, removeOnFail: true } as const;

/**
 * The options every email job is queued with. BullMQ's own defaults try a job
 * once and keep it for good, so one refused connection would lose a password
 * reset, and every address and tokenized link sent would stay in Redis.
 *
 * Five attempts, 10 s apart and doubling, span about two and a half minutes,
 * well inside a reset link's lifetime.
 *
 * It lives here because the queue has two producers that share no module: the
 * one `QueueModule` registers and Better Auth's (`email-queue.util.ts`).
 */
export const EMAIL_JOB_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 10_000 },
  ...KEEPS_NOTHING,
} as const satisfies DefaultJobOptions;

/**
 * The options every note to a guardian is queued with. Someone is waiting for
 * the answer, so the five attempts fit in about a minute; after that an email
 * is the better bet.
 */
export const NOTE_JOB_OPTIONS = {
  attempts: 5,
  backoff: { type: 'exponential', delay: 4_000 },
  ...KEEPS_NOTHING,
} as const satisfies DefaultJobOptions;
