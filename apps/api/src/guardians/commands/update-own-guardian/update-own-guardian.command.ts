import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { Locale } from '@dopaminita/shared';

export class UpdateOwnGuardianCommand extends CommandBase {
  readonly guardianId: string;
  readonly locale?: Locale;
  readonly email?: string | null;

  constructor(props: CommandProps<UpdateOwnGuardianCommand>) {
    super(props);
    this.guardianId = props.guardianId;
    this.locale = props.locale;
    this.email = props.email;
  }
}
