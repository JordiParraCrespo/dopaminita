import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { ResignGuardianCommand } from './resign-guardian.command';

/** Nobody has to go on guarding anyone, whatever the lock says. */
@CommandHandler(ResignGuardianCommand)
export class ResignGuardianCommandHandler implements ICommandHandler<ResignGuardianCommand, void> {
  constructor(@Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort) {}

  async execute({ guardianId }: ResignGuardianCommand): Promise<void> {
    const found = await this.guardians.findOne(guardianId);
    if (found.isNone()) throw new AppError(GuardianErrors.NOT_FOUND);
    const guardian = found.unwrap();
    guardian.leave('guardian');
    await this.guardians.delete(guardian);
  }
}
