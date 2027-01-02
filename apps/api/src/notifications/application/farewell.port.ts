import type { StageJobParams } from '@dopaminita/backend-ddd';

/**
 * Says goodbye to the guardians of an account that is being deleted. They go
 * with it, so who they are is read before.
 */
export interface FarewellPort {
  /** What is owed to them once the account is gone, for the transaction that deletes it. */
  prepare(ownerId: string): Promise<StageJobParams[]>;
}
