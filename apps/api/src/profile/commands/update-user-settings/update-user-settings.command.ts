import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { Locale, Theme } from '@dopaminita/shared';

/**
 * Replaces every preference at once — there is no partial variant on purpose,
 * so a client can never save a form it rendered from a read that has since gone
 * stale and silently revert someone else's change to a field it did not show.
 */
export class UpdateUserSettingsCommand extends CommandBase {
  readonly userId: string;
  readonly theme: Theme;
  readonly locale: Locale;

  constructor(props: CommandProps<UpdateUserSettingsCommand>) {
    super(props);
    this.userId = props.userId;
    this.theme = props.theme;
    this.locale = props.locale;
  }
}
