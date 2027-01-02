import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { PushSubscriptionInput } from '@dopaminita/shared';

export class SavePushCommand extends CommandBase {
  readonly guardianId: string;
  readonly deviceId: string;
  readonly subscription: PushSubscriptionInput;

  constructor(props: CommandProps<SavePushCommand>) {
    super(props);
    this.guardianId = props.guardianId;
    this.deviceId = props.deviceId;
    this.subscription = props.subscription;
  }
}
