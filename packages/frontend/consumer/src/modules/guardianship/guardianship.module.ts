import { ContainerModule } from 'inversify';
import { TOKENS } from '../../di/tokens';
import { GuardianshipRepository } from './guardianship.repository';
import { GuardianshipService } from './guardianship.service';

export const GuardianshipModule = new ContainerModule(({ bind }) => {
  bind(TOKENS.GuardianshipRepository).to(GuardianshipRepository).inSingletonScope();
  bind(TOKENS.GuardianshipService).to(GuardianshipService).inSingletonScope();
});
