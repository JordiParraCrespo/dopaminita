import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { GuardianCharacter } from '@dopaminita/shared';

export class UpdateGuardianCommand extends CommandBase {
  readonly ownerId: string;
  readonly guardianId: string;
  readonly name?: string;
  readonly character?: GuardianCharacter;

  constructor(props: CommandProps<UpdateGuardianCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.guardianId = props.guardianId;
    this.name = props.name;
    this.character = props.character;
  }
}
