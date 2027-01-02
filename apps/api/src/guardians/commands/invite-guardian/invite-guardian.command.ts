import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { GuardianCharacter, Locale } from '@dopaminita/shared';

export class InviteGuardianCommand extends CommandBase {
  readonly ownerId: string;
  readonly name: string;
  readonly character: GuardianCharacter;
  readonly locale: Locale;
  /** The digest of the link's token; the token itself stays with the caller. */
  readonly inviteHash: string;
  readonly now: Date;

  constructor(props: CommandProps<InviteGuardianCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.name = props.name;
    this.character = props.character;
    this.locale = props.locale;
    this.inviteHash = props.inviteHash;
    this.now = props.now;
  }
}
