import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class NudgeRequestCommand extends CommandBase {
  readonly ownerId: string;
  readonly requestId: string;

  constructor(props: CommandProps<NudgeRequestCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.requestId = props.requestId;
  }
}
