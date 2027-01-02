import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { RequestKind, RequestSource } from '@dopaminita/shared';

export class CreateRequestCommand extends CommandBase {
  readonly ownerId: string;
  readonly kind: RequestKind;
  readonly blockIds: string[];
  readonly minutes: number;
  readonly reason: string;
  readonly source: RequestSource;

  constructor(props: CommandProps<CreateRequestCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.kind = props.kind;
    this.blockIds = props.blockIds;
    this.minutes = props.minutes;
    this.reason = props.reason;
    this.source = props.source;
  }
}
