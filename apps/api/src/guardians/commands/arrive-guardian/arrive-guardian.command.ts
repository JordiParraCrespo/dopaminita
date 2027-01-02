import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class ArriveGuardianCommand extends CommandBase {
  readonly guardianId: string;
  readonly deviceId: string;

  constructor(props: CommandProps<ArriveGuardianCommand>) {
    super(props);
    this.guardianId = props.guardianId;
    this.deviceId = props.deviceId;
  }
}
