import { CommandBase, type CommandProps } from '@dopaminita/backend-ddd';
import type { BlockService } from '@dopaminita/shared';

export class CreateBlockCommand extends CommandBase {
  readonly ownerId: string;
  readonly name: string;
  readonly service: BlockService;
  readonly domains?: string[];

  constructor(props: CommandProps<CreateBlockCommand>) {
    super(props);
    this.ownerId = props.ownerId;
    this.name = props.name;
    this.service = props.service;
    this.domains = props.domains;
  }
}
