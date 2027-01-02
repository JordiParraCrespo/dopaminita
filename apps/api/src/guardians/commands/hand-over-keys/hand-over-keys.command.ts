import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class HandOverKeysCommand extends CommandBase {
  readonly ownerId: string;

  constructor(props: CommandProps<HandOverKeysCommand>) {
    super(props);
    this.ownerId = props.ownerId;
  }
}
