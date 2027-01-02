import { randomUUID } from 'node:crypto';
import {
  AggregateRoot,
  ArgumentInvalidException,
  type CreateEntityProps,
} from '@dopaminita/backend-ddd';
import {
  GUARDIAN_CHARACTERS,
  type GuardianCharacter,
  LOCK_LIMITS,
  type Locale,
} from '@dopaminita/shared';
import {
  type GuardianChange,
  GuardianChangedDomainEvent,
} from './events/guardian-changed.domain-event';

export interface GuardianProps {
  ownerId: string;
  /** What the owner calls them: `Mum`, `Laia`. */
  name: string;
  character: GuardianCharacter;
  locale: Locale;
  /** Only the guardian sets it: whoever reads this mailbox can become the guardian. */
  email: string | null;
  inviteHash: string | null;
  inviteExpiresAt: Date | null;
  /** When their browser first came with the key; null while the invitation is out. */
  joinedAt: Date | null;
}

const DAY = 24 * 60 * 60 * 1000;

export class GuardianEntity extends AggregateRoot<GuardianProps> {
  static create(create: CreateEntityProps<GuardianProps>): GuardianEntity {
    return new GuardianEntity(create);
  }

  static invite(
    person: Pick<GuardianProps, 'ownerId' | 'name' | 'character' | 'locale'>,
    inviteHash: string,
    now: Date,
  ): GuardianEntity {
    const guardian = new GuardianEntity({
      id: randomUUID(),
      props: {
        ...person,
        email: null,
        inviteHash,
        inviteExpiresAt: GuardianEntity.inviteEnd(now),
        joinedAt: null,
      },
    });
    guardian.raise('invited', 'the activity list shows who was asked');
    return guardian;
  }

  /** When an invitation sent at `now` stops working. */
  static inviteEnd(now: Date): Date {
    return new Date(now.getTime() + LOCK_LIMITS.INVITE_DAYS * DAY);
  }

  get ownerId(): string {
    return this.props.ownerId;
  }

  get name(): string {
    return this.props.name;
  }

  get character(): GuardianCharacter {
    return this.props.character;
  }

  get locale(): Locale {
    return this.props.locale;
  }

  get email(): string | null {
    return this.props.email;
  }

  get joinedAt(): Date | null {
    return this.props.joinedAt;
  }

  get inviteHash(): string | null {
    return this.props.inviteHash;
  }

  get inviteExpiresAt(): Date | null {
    return this.props.inviteExpiresAt;
  }

  get isActive(): boolean {
    return this.props.joinedAt !== null;
  }

  isInviteOpen(now: Date): boolean {
    return this.props.inviteExpiresAt !== null && this.props.inviteExpiresAt > now;
  }

  /** When the invitation that is out was sent; null when none is. */
  get invitedAt(): Date | null {
    const end = this.props.inviteExpiresAt;
    return end && new Date(end.getTime() - LOCK_LIMITS.INVITE_DAYS * DAY);
  }

  rename(change: { name?: string; character?: GuardianCharacter }): void {
    if (change.name !== undefined) this.props.name = change.name;
    if (change.character !== undefined) this.props.character = change.character;
    this.touch();
  }

  /** What guardians change about themselves. */
  updateSelf(change: { locale?: Locale; email?: string | null }): void {
    if (change.locale !== undefined) this.props.locale = change.locale;
    if (change.email !== undefined) this.props.email = change.email;
    this.touch();
  }

  /** A new link for the same guardian. The one sent before stops working. */
  renewInvite(inviteHash: string, now: Date): void {
    this.props.inviteHash = inviteHash;
    this.props.inviteExpiresAt = GuardianEntity.inviteEnd(now);
    this.touch();
  }

  /** Uses the invitation up. Someone who joined before is back on a new browser, not new. */
  arrive(now: Date): void {
    this.props.inviteHash = null;
    this.props.inviteExpiresAt = null;
    if (!this.props.joinedAt) {
      this.props.joinedAt = now;
      this.raise('joined', 'the owner and the other guardians have to know who holds a key');
    }
    this.touch();
  }

  /** Called before the row is deleted, by whom it says. */
  leave(by: 'guardian' | 'owner'): void {
    this.raise(
      by === 'guardian' ? 'left' : 'removed',
      'the owner and the other guardians have to know who no longer holds a key',
    );
  }

  private raise(change: GuardianChange, reason: string): void {
    this.addEvent(
      new GuardianChangedDomainEvent({
        aggregateId: this.id,
        ownerId: this.props.ownerId,
        change,
        name: this.props.name,
        character: this.props.character,
        reason,
      }),
    );
  }

  private touch(): void {
    this.setUpdatedAt(new Date());
    this.validate();
  }

  public validate(): void {
    if (!this.props.name.trim()) throw new ArgumentInvalidException('A guardian needs a name');
    if (!GUARDIAN_CHARACTERS.includes(this.props.character)) {
      throw new ArgumentInvalidException(`Unknown character: ${this.props.character}`);
    }
  }
}
