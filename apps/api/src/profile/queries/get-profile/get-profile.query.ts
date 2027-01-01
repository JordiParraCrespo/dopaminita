import { QueryBase } from '@dopaminita/backend-ddd';

export class GetProfileQuery extends QueryBase {
  readonly userId: string;

  constructor(userId: string) {
    super();
    this.userId = userId;
  }
}
