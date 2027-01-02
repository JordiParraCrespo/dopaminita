import { QueryBase } from '@dopaminita/backend-ddd';

export class GetFarewellQuery extends QueryBase {
  constructor(readonly ownerId: string) {
    super();
  }
}
