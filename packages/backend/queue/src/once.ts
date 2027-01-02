/**
 * The BullMQ options of a job that runs once: for an hour a second one with the
 * same id is taken for a copy, even when the first was done and deleted long
 * ago. A `jobId` says so only for as long as the job itself is kept.
 */
export const once = (id: string) => ({ deduplication: { id, ttl: 60 * 60 * 1000 } });
