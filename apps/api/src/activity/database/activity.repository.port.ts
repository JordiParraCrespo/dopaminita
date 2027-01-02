import type { Activity } from '../domain/activity.types';

export interface ActivityRepositoryPort {
  /** Keeps it once, however many times it is told. */
  record(activity: Activity): Promise<void>;
  /** The newest `limit` older than `before`, or the newest there are. */
  findNewest(ownerId: string, limit: number, before?: string): Promise<Activity[]>;
}
