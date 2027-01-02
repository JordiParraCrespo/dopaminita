import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class ApproveRequestCommand extends CommandBase {
  readonly guardianId: string;
  readonly requestId: string;
  /** The PIN the guardian is about to read out. Only its digest is kept. */
  readonly pin: string;
  readonly now: Date;

  constructor(props: CommandProps<ApproveRequestCommand>) {
    super(props);
    this.guardianId = props.guardianId;
    this.requestId = props.requestId;
    this.pin = props.pin;
    this.now = props.now;
  }
}
