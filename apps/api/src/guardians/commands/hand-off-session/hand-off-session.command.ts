import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class HandOffSessionCommand extends CommandBase {
  readonly guardianId: string;
  readonly code: string;
  readonly seat: { tokenHash: string; label: string };

  constructor(props: CommandProps<HandOffSessionCommand>) {
    super(props);
    this.guardianId = props.guardianId;
    this.code = props.code;
    this.seat = props.seat;
  }
}
