import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class DeleteBlockCommand extends CommandBase {
  readonly ownerId: string;
  readonly blockId: string;

  constructor(props: CommandProps<DeleteBlockCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.blockId = props.blockId;
  }
}
