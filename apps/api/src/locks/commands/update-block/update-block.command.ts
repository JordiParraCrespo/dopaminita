import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';

export class UpdateBlockCommand extends CommandBase {
  readonly ownerId: string;
  readonly blockId: string;
  readonly name?: string;
  readonly domains?: string[];
  readonly onPhone?: boolean;

  constructor(props: CommandProps<UpdateBlockCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.blockId = props.blockId;
    this.name = props.name;
    this.domains = props.domains;
    this.onPhone = props.onPhone;
  }
}
