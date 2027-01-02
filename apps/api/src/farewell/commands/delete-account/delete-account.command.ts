import type { IncomingHttpHeaders } from 'node:http';
import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class DeleteAccountCommand extends CommandBase {
  readonly headers: IncomingHttpHeaders;
  readonly userId: string;
  /** Left out by an account that has none. */
  readonly password?: string;

  constructor(props: CommandProps<DeleteAccountCommand>) {
    super(props);
    this.headers = props.headers;
    this.userId = props.userId;
    this.password = props.password;
  }
}
