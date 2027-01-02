import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class RemoveGuardianCommand extends CommandBase {
  readonly ownerId: string;
  readonly guardianId: string;

  constructor(props: CommandProps<RemoveGuardianCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.guardianId = props.guardianId;
  }
}
