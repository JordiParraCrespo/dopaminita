import { randomUUID } from 'node:crypto';
import {
  AggregateRoot,
  ArgumentInvalidException,
  type CreateEntityProps,
} from '@dopaminita/backend-ddd';
import { type DeviceKind, type DeviceProtection, LOCK_LIMITS } from '@dopaminita/shared';
import { type DeviceMove, DeviceMovedDomainEvent } from './events/device-moved.domain-event';

export interface DeviceProps {
  ownerId: string;
  kind: DeviceKind;
  name: string;
  installId: string;
  /** The digest of what the device says goodbye with when it is uninstalled. */
  goodbyeHash: string;
  /** Whether it can block, as it last said itself. */
  protection: DeviceProtection;
  version: string;
  lastSeenAt: Date;
  /** Since when it has been missed; null while it keeps checking in. */
  quietAt: Date | null;
  goneAt: Date | null;
}

export type DeviceReport = Pick<DeviceProps, 'protection' | 'version'>;
export type DeviceRegistration = DeviceReport &
  Pick<DeviceProps, 'kind' | 'name' | 'installId' | 'goodbyeHash'>;

const HOUR = 60 * 60 * 1000;

/** An iPhone or a Chrome that does the blocking, and how well it is doing it. */
export class DeviceEntity extends AggregateRoot<DeviceProps> {
  static create(create: CreateEntityProps<DeviceProps>): DeviceEntity {
    return new DeviceEntity(create);
  }

  static register(ownerId: string, registration: DeviceRegistration, now: Date): DeviceEntity {
    const device = new DeviceEntity({
      id: randomUUID(),
      createdAt: now,
      updatedAt: now,
      props: { ...registration, ownerId, lastSeenAt: now, quietAt: null, goneAt: null },
    });
    device.raise('added', 'the activity list shows where the lock works');
    return device;
  }

  /** A device last seen before this has been quiet for too long. */
  static quietBefore(now: Date): Date {
    return new Date(now.getTime() - LOCK_LIMITS.QUIET_AFTER_HOURS * HOUR);
  }

  get ownerId(): string {
    return this.props.ownerId;
  }

  get installId(): string {
    return this.props.installId;
  }

  /** What the guardians should believe about it. */
  get state(): 'on' | 'off' | 'quiet' | 'gone' {
    if (this.props.goneAt) return 'gone';
    return this.props.quietAt ? 'quiet' : this.props.protection;
  }

  /** The same installation signs in again, perhaps under a new name. */
  registerAgain({ name, goodbyeHash, ...report }: DeviceRegistration, now: Date): void {
    this.props.name = name;
    this.props.goodbyeHash = goodbyeHash;
    this.checkIn(report, now);
    this.validate();
  }

  checkIn({ protection, version }: DeviceReport, now: Date): void {
    const before = this.state;
    Object.assign(this.props, {
      protection,
      version,
      lastSeenAt: now,
      quietAt: null,
      goneAt: null,
    });
    this.setUpdatedAt(now);
    if (this.state !== before) {
      this.raise(protection, 'the guardians have to know whether the lock works there');
    }
  }

  missed(now: Date): void {
    if (this.props.quietAt || this.props.goneAt) return;
    this.props.quietAt = now;
    this.setUpdatedAt(now);
    this.raise('quiet', 'silence is what switching the app off looks like from here');
  }

  sayGoodbye(now: Date): void {
    if (this.props.goneAt) return;
    this.props.goneAt = now;
    this.setUpdatedAt(now);
    this.raise('gone', 'the guardians have to know that nothing is blocked there');
  }

  private raise(move: DeviceMove, reason: string): void {
    const { ownerId, kind, name } = this.props;
    this.addEvent(
      new DeviceMovedDomainEvent({ aggregateId: this.id, ownerId, move, kind, name, reason }),
    );
  }

  public validate(): void {
    if (!this.props.name.trim()) throw new ArgumentInvalidException('A device needs a name');
  }
}
