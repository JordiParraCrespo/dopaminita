import { QueryBase } from '@dopaminita/backend-ddd';
import type { GuardianEntity } from '../../domain/guardian.entity';

export class GetManifestQuery extends QueryBase {
  constructor(readonly guardian: GuardianEntity) {
    super();
  }
}
