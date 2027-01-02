import { QUEUE_NAMES } from '@dopaminita/shared';
import { Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { EMAIL_JOB_OPTIONS } from '../../config/queue-options.config';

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
  },
  defaultJobOptions: EMAIL_JOB_OPTIONS,
});

// A BullMQ queue is an EventEmitter, so an `error` from its Redis connection —
// a restart, a failover, a dropped idle socket — is an unhandled `error` event
// and would take the process down. The queue reconnects on its own, so log and
// carry on. This queue lives outside the DI container, so nothing else owns it.
emailQueue.on('error', (error: Error) => {
  new Logger('EmailQueue').warn(`Redis connection error: ${error.message}`);
});
