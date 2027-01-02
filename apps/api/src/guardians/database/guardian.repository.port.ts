import type { Option } from 'oxide.ts';
import type { GuardianEntity } from '../domain/guardian.entity';

/** A browser to seat as the guardian: the digest of its cookie, and a name for it. */
export interface NewSeat {
  tokenHash: string;
  label: string;
}

export interface GuardianRepositoryPort {
  /** Adds the guardian, or answers false when the person already has `cap` of them. */
  insertWithin(guardian: GuardianEntity, cap: number): Promise<boolean>;
  save(guardian: GuardianEntity): Promise<void>;
  delete(guardian: GuardianEntity): Promise<void>;
  /** In the order they were asked. */
  findByOwner(ownerId: string): Promise<GuardianEntity[]>;
  findOne(id: string): Promise<Option<GuardianEntity>>;
  findByInvite(inviteHash: string): Promise<Option<GuardianEntity>>;
  /**
   * Hands the guardian whose invitation this is to `accept` while nobody else
   * can use it, then keeps the change and the seat together. `None` when the
   * invitation is gone, which is what the second of two taps finds.
   */
  useInvite(
    inviteHash: string,
    seat: NewSeat,
    accept: (guardian: GuardianEntity) => void,
  ): Promise<Option<GuardianEntity>>;
}
