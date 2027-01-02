import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { UpdateGuardianCommand } from './update-guardian.command';

/** What the owner calls a guardian is the owner's to change, locked or not. */
@CommandHandler(UpdateGuardianCommand)
export class UpdateGuardianCommandHandler implements ICommandHandler<UpdateGuardianCommand, void> {
  constructor(@Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort) {}

  async execute({ ownerId, guardianId, name, character }: UpdateGuardianCommand): Promise<void> {
    const guardian = (await this.guardians.findOne(guardianId)).filter(
      (found) => found.ownerId === ownerId,
    );
    if (guardian.isNone()) throw new AppError(GuardianErrors.NOT_FOUND);
    const found = guardian.unwrap();
    found.rename({ name, character });
    await this.guardians.save(found);
  }
}
