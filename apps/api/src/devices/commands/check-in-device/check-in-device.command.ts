import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { DeviceProtection } from '@dopaminita/shared';

export class CheckInDeviceCommand extends CommandBase {
  readonly ownerId: string;
  readonly deviceId: string;
  readonly protection: DeviceProtection;
  readonly version: string;

  constructor(props: CommandProps<CheckInDeviceCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.deviceId = props.deviceId;
    this.protection = props.protection;
    this.version = props.version;
  }
}
