import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { Locale } from '@dopaminita/shared';

export class AcceptInviteCommand extends CommandBase {
  readonly token: string;
  readonly locale: Locale;
  /** Who is signed in on this browser, if anyone is. */
  readonly userId: string | null;
  readonly seat: { tokenHash: string; label: string };

  constructor(props: CommandProps<AcceptInviteCommand>) {
    super(props);
    this.token = props.token;
    this.locale = props.locale;
    this.userId = props.userId;
    this.seat = props.seat;
  }
}
