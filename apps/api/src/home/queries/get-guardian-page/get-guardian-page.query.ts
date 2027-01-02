import { QueryBase } from '@dopaminita/backend-ddd';
import type { SeatedGuardian } from '../../../guardians/guards/guardian.guard';

export class GetGuardianPageQuery extends QueryBase {
  constructor(readonly seated: SeatedGuardian) {
    super();
  }
}
