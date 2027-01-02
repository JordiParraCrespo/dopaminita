import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class RemoveDeviceCommand extends CommandBase {
  readonly ownerId: string;
  readonly deviceId: string;

  constructor(props: CommandProps<RemoveDeviceCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.deviceId = props.deviceId;
  }
}
