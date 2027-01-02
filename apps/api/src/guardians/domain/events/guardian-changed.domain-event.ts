import { DomainEvent, type DomainEventProps } from '@dopaminita/backend-ddd';

/** `left` is the guardian's own doing, `removed` the owner's. */
export type GuardianChange = 'invited' | 'joined' | 'left' | 'removed';

export class GuardianChangedDomainEvent extends DomainEvent {
  readonly ownerId: string;
  readonly change: GuardianChange;
  readonly name: string;

  constructor(props: DomainEventProps<GuardianChangedDomainEvent>) {
    super(props);
    this.ownerId = props.ownerId;
    this.change = props.change;
    this.name = props.name;
  }
}
