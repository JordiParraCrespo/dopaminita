import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class OpenRequestCommand extends CommandBase {
  readonly ownerId: string;
  readonly requestId: string;
  /** Left out to open what nobody answered for a day. */
  readonly pin?: string;

  constructor(props: CommandProps<OpenRequestCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.requestId = props.requestId;
    this.pin = props.pin;
  }
}
