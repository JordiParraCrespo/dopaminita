import { QueryBase } from '@dopaminita/backend-ddd';

export class GetManifestQuery extends QueryBase {
  constructor(
    readonly guardianId: string,
    readonly code: string,
  ) {
    super();
  }
}
