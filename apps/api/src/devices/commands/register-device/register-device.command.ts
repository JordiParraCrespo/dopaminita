import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { DeviceKind, DeviceProtection } from '@dopaminita/shared';

export class RegisterDeviceCommand extends CommandBase {
  readonly ownerId: string;
  readonly kind: DeviceKind;
  readonly name: string;
  readonly installId: string;
  readonly protection: DeviceProtection;
  readonly version: string;
  readonly goodbyeHash: string;

  constructor(props: CommandProps<RegisterDeviceCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.kind = props.kind;
    this.name = props.name;
    this.installId = props.installId;
    this.protection = props.protection;
    this.version = props.version;
    this.goodbyeHash = props.goodbyeHash;
  }
}
