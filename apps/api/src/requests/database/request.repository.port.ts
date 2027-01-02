import type { Option } from 'oxide.ts';
import type { RequestEntity } from '../domain/request.entity';

export interface RequestRepositoryPort {
  /** Adds the request, or answers false when the person has one waiting already. */
  insert(request: RequestEntity): Promise<boolean>;
  /**
   * Applies `change` to the person's request as it is now, holding its row until
   * the result is committed: of two PINs typed at once, the second sees what the
   * first one did. A change window opened or ended by it is written to the
   * person's lock in the same step.
   */
  edit(
    where: { id: string; ownerId: string },
    change: (request: RequestEntity) => void,
  ): Promise<Option<RequestEntity>>;
  findWaiting(ownerId: string): Promise<RequestEntity | null>;
  /** What is open at `now`, the one that ends last first. */
  findOpen(ownerId: string, now: Date): Promise<RequestEntity[]>;
  findLatest(ownerId: string): Promise<RequestEntity | null>;
}
