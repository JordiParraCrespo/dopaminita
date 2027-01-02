import { QueryBase } from '@dopaminita/backend-ddd';

export class ListActivityQuery extends QueryBase {
  constructor(
    readonly ownerId: string,
    readonly limit: number,
    readonly before?: string,
  ) {
    super();
  }
}
