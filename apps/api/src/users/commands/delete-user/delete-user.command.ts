import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class DeleteUserCommand extends CommandBase {
  readonly userId: string;
  /** Who asked, held to `AccountChangePort`; `null` says an internal caller, never a forgotten one. */
  readonly actorId: string | null;

  constructor(props: CommandProps<DeleteUserCommand>) {
    super(props);
    this.userId = props.userId;
    this.actorId = props.actorId;
  }
}
