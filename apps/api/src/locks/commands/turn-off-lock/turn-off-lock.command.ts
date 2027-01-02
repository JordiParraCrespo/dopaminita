import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class TurnOffLockCommand extends CommandBase {
  readonly ownerId: string;

  constructor(props: CommandProps<TurnOffLockCommand>) {
    super(props);
    this.ownerId = props.ownerId;
  }
}
