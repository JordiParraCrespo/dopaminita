import { DomainEvent, type DomainEventProps } from '@dopaminita/backend-ddd';
import type { GuardianCharacter } from '@dopaminita/shared';

/** `left` is the guardian's own doing, `removed` the owner's. */
export type GuardianChange = 'invited' | 'joined' | 'left' | 'removed';

export class GuardianChangedDomainEvent extends DomainEvent {
  readonly ownerId: string;
  readonly change: GuardianChange;
  readonly name: string;
  readonly character: GuardianCharacter;

  constructor(props: DomainEventProps<GuardianChangedDomainEvent>) {
    super(props);
    this.ownerId = props.ownerId;
    this.change = props.change;
    this.name = props.name;
    this.character = props.character;
  }
}
