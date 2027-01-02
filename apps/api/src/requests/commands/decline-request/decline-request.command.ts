import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class DeclineRequestCommand extends CommandBase {
  readonly guardianId: string;
  readonly requestId: string;
  readonly message: string;

  constructor(props: CommandProps<DeclineRequestCommand>) {
    super(props);
    this.guardianId = props.guardianId;
    this.requestId = props.requestId;
    this.message = props.message;
  }
}
