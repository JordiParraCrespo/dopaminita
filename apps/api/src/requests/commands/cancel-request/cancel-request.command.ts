import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class CancelRequestCommand extends CommandBase {
  readonly ownerId: string;
  readonly requestId: string;

  constructor(props: CommandProps<CancelRequestCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.requestId = props.requestId;
  }
}
