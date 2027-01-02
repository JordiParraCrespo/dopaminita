import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { ArriveGuardianCommand } from './arrive-guardian.command';

/**
 * The browser that accepted an invitation came back with its cookie, which
 * makes its person the guardian and uses the link up. Not when they accept: an
 * answer can get lost on its way, and a browser can refuse the cookie. Then
 * nobody would hold the key, and no link would be left to try again with.
 */
@CommandHandler(ArriveGuardianCommand)
export class ArriveGuardianCommandHandler implements ICommandHandler<ArriveGuardianCommand, void> {
  constructor(@Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort) {}

  async execute({ guardianId, deviceId }: ArriveGuardianCommand): Promise<void> {
    const now = new Date();
    const isIn = await this.guardians.letIn(guardianId, deviceId, (guardian) =>
      guardian.arrive(now),
    );
    if (!isIn) throw new AppError(GuardianErrors.SIGNED_OUT);
  }
}
