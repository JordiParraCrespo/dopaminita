import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class SayGoodbyeCommand extends CommandBase {
  readonly goodbyeHash: string;

  constructor(props: CommandProps<SayGoodbyeCommand>) {
    super(props);
    this.goodbyeHash = props.goodbyeHash;
  }
}
