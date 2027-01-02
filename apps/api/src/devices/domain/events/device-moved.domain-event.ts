import { DomainEvent, type DomainEventProps } from '@dopaminita/backend-ddd';
import type { DeviceKind } from '@dopaminita/shared';

/**
 * `added` the first time, `on` and `off` as the device says it can block or
 * not, `quiet` when it stopped saying anything, `gone` when it was removed.
 */
export type DeviceMove = 'added' | 'on' | 'off' | 'quiet' | 'gone';

export class DeviceMovedDomainEvent extends DomainEvent {
  readonly ownerId: string;
  readonly move: DeviceMove;
  readonly kind: DeviceKind;
  readonly name: string;

  constructor(props: DomainEventProps<DeviceMovedDomainEvent>) {
    super(props);
    this.ownerId = props.ownerId;
    this.move = props.move;
    this.kind = props.kind;
    this.name = props.name;
  }
}
