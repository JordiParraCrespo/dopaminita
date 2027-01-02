import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { UpdateOwnGuardianCommand } from './update-own-guardian.command';

@CommandHandler(UpdateOwnGuardianCommand)
export class UpdateOwnGuardianCommandHandler
  implements ICommandHandler<UpdateOwnGuardianCommand, void>
{
  constructor(@Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort) {}

  async execute({ guardianId, locale, email }: UpdateOwnGuardianCommand): Promise<void> {
    const found = await this.guardians.findOne(guardianId);
    if (found.isNone()) throw new AppError(GuardianErrors.NOT_FOUND);
    const guardian = found.unwrap();
    guardian.updateSelf({ locale, email });
    await this.guardians.save(guardian);
  }
}
