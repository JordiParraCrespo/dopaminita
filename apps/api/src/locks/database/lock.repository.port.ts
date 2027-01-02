import type { LockEntity } from '../domain/lock.entity';

export interface LockRepositoryPort {
  /** The person's lock, or the one they would have had they never touched it. */
  of(ownerId: string): Promise<LockEntity>;
  save(lock: LockEntity): Promise<void>;
}
