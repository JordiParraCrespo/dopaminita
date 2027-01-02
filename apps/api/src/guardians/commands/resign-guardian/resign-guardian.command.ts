import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class ResignGuardianCommand extends CommandBase {
  readonly guardianId: string;

  constructor(props: CommandProps<ResignGuardianCommand>) {
    super(props);
    this.guardianId = props.guardianId;
  }
}
