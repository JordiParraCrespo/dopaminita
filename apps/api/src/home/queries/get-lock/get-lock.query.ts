import { QueryBase } from '@dopaminita/backend-ddd';

export class GetLockQuery extends QueryBase {
  constructor(readonly ownerId: string) {
    super();
  }
}
