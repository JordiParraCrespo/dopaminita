import { AggregateRoot, type CreateEntityProps } from '@dopaminita/backend-ddd';
import { LockTurnedDomainEvent } from './events/lock-turned.domain-event';

export interface LockProps {
  /** When the guardians were given the keys; null while nobody holds them. */
  lockedAt: Date | null;
  /** A guardian allowed changes until then. */
  changesUntil: Date | null;
}

/**
 * Whether a person's rules are theirs to loosen. Keyed by the person: there is
 * one lock each. Tightening is always free; loosening (taking something off
 * the list, adding or removing a guardian, switching off) is not, once the
 * guardians hold the keys.
 */
export class LockEntity extends AggregateRoot<LockProps> {
  static create(create: CreateEntityProps<LockProps>): LockEntity {
    return new LockEntity(create);
  }

  /** The lock of someone who never touched it. */
  static untouched(ownerId: string): LockEntity {
    return new LockEntity({ id: ownerId, props: { lockedAt: null, changesUntil: null } });
  }

  get ownerId(): string {
    return this.id;
  }

  get lockedAt(): Date | null {
    return this.props.lockedAt;
  }

  get isOn(): boolean {
    return this.props.lockedAt !== null;
  }

  /** Until when the rules may be loosened with the keys handed over; null when they may not. */
  changesUntil(now: Date): Date | null {
    const until = this.props.changesUntil;
    return this.isOn && until && until > now ? until : null;
  }

  canLoosen(now: Date): boolean {
    return !this.isOn || this.changesUntil(now) !== null;
  }

  handOverKeys(now: Date): void {
    if (this.isOn) {
      this.props.changesUntil = null;
      return;
    }
    this.props.lockedAt = now;
    this.props.changesUntil = null;
    this.setUpdatedAt(now);
    this.addEvent(
      new LockTurnedDomainEvent({
        aggregateId: this.id,
        ownerId: this.id,
        on: true,
        reason: 'the guardians hold the keys from now on',
      }),
    );
  }

  turnOff(now: Date): void {
    if (!this.isOn) return;
    this.props.lockedAt = null;
    this.props.changesUntil = null;
    this.setUpdatedAt(now);
    this.addEvent(
      new LockTurnedDomainEvent({
        aggregateId: this.id,
        ownerId: this.id,
        on: false,
        reason: 'the guardians have to know that the lock is off',
      }),
    );
  }

  public validate(): void {}
}
