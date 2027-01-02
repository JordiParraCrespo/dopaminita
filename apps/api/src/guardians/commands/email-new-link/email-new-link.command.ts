import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class EmailNewLinkCommand extends CommandBase {
  readonly guardianId: string;

  constructor(props: CommandProps<EmailNewLinkCommand>) {
    super(props);
    this.guardianId = props.guardianId;
  }
}
