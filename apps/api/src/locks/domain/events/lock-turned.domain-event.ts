import { DomainEvent, type DomainEventProps } from '@dopaminita/backend-ddd';

/** The keys went to the guardians (`on`), or the lock was switched off. */
export class LockTurnedDomainEvent extends DomainEvent {
  readonly ownerId: string;
  readonly on: boolean;

  constructor(props: DomainEventProps<LockTurnedDomainEvent>) {
    super(props);
    this.ownerId = props.ownerId;
    this.on = props.on;
  }
}
