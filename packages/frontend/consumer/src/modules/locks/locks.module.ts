import { ContainerModule } from 'inversify';
import { TOKENS } from '../../di/tokens';
import { LocksRepository } from './locks.repository';
import { LocksService } from './locks.service';

export const LocksModule = new ContainerModule(({ bind }) => {
  bind(TOKENS.LocksRepository).to(LocksRepository).inSingletonScope();
  bind(TOKENS.LocksService).to(LocksService).inSingletonScope();
});
