import { QueryBase } from '@dopaminita/backend-ddd';

export class GetUserSettingsQuery extends QueryBase {
  readonly userId: string;

  constructor(userId: string) {
    super();
    this.userId = userId;
  }
}
