import type { Option } from 'oxide.ts';
import type { BlockEntity } from '../domain/block.entity';

export type InsertBlockOutcome = 'inserted' | 'exists' | 'full';

export interface BlockRepositoryPort {
  /** Adds the block unless its service is already there or the person has `cap` of them. */
  insertWithin(block: BlockEntity, cap: number): Promise<InsertBlockOutcome>;
  save(block: BlockEntity): Promise<void>;
  delete(block: BlockEntity): Promise<void>;
  /** Oldest first, which is the order people see them in. */
  findByOwner(ownerId: string): Promise<BlockEntity[]>;
  findOne(ownerId: string, id: string): Promise<Option<BlockEntity>>;
}
