import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class ForgetPushCommand extends CommandBase {
  readonly deviceId: string;

  constructor(props: CommandProps<ForgetPushCommand>) {
    super(props);
    this.deviceId = props.deviceId;
  }
}
