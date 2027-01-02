import { describeError } from '@dopaminita/backend-ddd';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { EMAIL_JOB_OPTIONS } from '../../config/queue-options.config';

const logger = new Logger('EmailQueue');

/**
 * Standalone BullMQ queue used by the Better Auth instance to enqueue
 * transactional emails (password reset, email verification).
 *
 * Better Auth is configured outside of the NestJS DI container, so it cannot
 * inject the queue provided by `@nestjs/bullmq`. Instead it pushes jobs onto
 * the same Redis queue, which is consumed by the existing `EmailProcessor`
 * worker registered in `QueueModule`.
 */
export const emailQueue = new Queue(QUEUE_NAMES.EMAIL, {
  connection: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: Number.parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    // What is added while Redis is away waits for it, however long that is.
    maxRetriesPerRequest: null,
  },
  defaultJobOptions: EMAIL_JOB_OPTIONS,
});

// A BullMQ queue is an EventEmitter, so an `error` from its Redis connection —
// a restart, a failover, a dropped idle socket — is an unhandled `error` event
// and would take the process down. The queue reconnects on its own, so log and
// carry on. This queue lives outside the DI container, so nothing else owns it.
emailQueue.on('error', (error: Error) => {
  logger.warn(`Redis connection error: ${error.message}`);
});

/**
 * Leaves an email with the queue. Nobody waits for it: the time an answer takes
 * would tell who has an account here, and with Redis away there would be no
 * answer at all.
 */
export function queueEmail(name: string, email: Record<string, unknown>): void {
  emailQueue.add(name, email).catch((error: unknown) => {
    logger.error(`The ${name} email was not queued: ${describeError(error)}`);
  });
}
