import { QueryBase } from '@dopaminita/backend-ddd';

export class PreviewInviteQuery extends QueryBase {
  constructor(readonly token: string) {
    super();
  }
}
