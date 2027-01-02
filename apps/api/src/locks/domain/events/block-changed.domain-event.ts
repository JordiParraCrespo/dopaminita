import { DomainEvent, type DomainEventProps } from '@dopaminita/backend-ddd';

export type BlockChange = 'added' | 'changed' | 'removed';

/** Something was put on the list, taken off it, or had its sites changed. */
export class BlockChangedDomainEvent extends DomainEvent {
  readonly ownerId: string;
  readonly change: BlockChange;
  readonly name: string;

  constructor(props: DomainEventProps<BlockChangedDomainEvent>) {
    super(props);
    this.ownerId = props.ownerId;
    this.change = props.change;
    this.name = props.name;
  }
}
