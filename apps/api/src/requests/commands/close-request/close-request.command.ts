import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class CloseRequestCommand extends CommandBase {
  readonly ownerId: string;
  readonly requestId: string;

  constructor(props: CommandProps<CloseRequestCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.requestId = props.requestId;
  }
}
