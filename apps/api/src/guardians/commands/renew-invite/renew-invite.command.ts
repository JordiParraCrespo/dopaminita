import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class RenewInviteCommand extends CommandBase {
  readonly ownerId: string;
  readonly guardianId: string;
  readonly inviteHash: string;
  readonly now: Date;

  constructor(props: CommandProps<RenewInviteCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.guardianId = props.guardianId;
    this.inviteHash = props.inviteHash;
    this.now = props.now;
  }
}
