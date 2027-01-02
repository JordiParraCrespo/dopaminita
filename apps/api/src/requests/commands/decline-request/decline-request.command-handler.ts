import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianRepositoryPort } from '../../../guardians/database/guardian.repository.port';
import { GuardianErrors } from '../../../guardians/domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../../guardians/guardians.di-tokens';
import type { RequestRepositoryPort } from '../../database/request.repository.port';
import { RequestErrors } from '../../domain/request.errors';
import { REQUEST_REPOSITORY } from '../../requests.di-tokens';
import { DeclineRequestCommand } from './decline-request.command';

@CommandHandler(DeclineRequestCommand)
export class DeclineRequestCommandHandler implements ICommandHandler<DeclineRequestCommand, void> {
  constructor(
    @Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
  ) {}

  async execute({ guardianId, requestId, message }: DeclineRequestCommand): Promise<void> {
    const guardian = await this.guardians.findOne(guardianId);
    if (guardian.isNone()) throw new AppError(GuardianErrors.NOT_FOUND);
    const { ownerId, name, character } = guardian.unwrap();
    const everyone = (await this.guardians.findByOwner(ownerId))
      .filter(({ isActive }) => isActive)
      .map(({ id }) => id);
    let declined = false;
    const request = await this.requests.edit({ id: requestId, ownerId }, (found) => {
      const refuser = { id: guardianId, name, character };
      declined = found.decline(refuser, message, everyone, new Date());
    });
    if (request.isNone()) throw new AppError(RequestErrors.NOT_FOUND);
    if (!declined) throw new AppError(RequestErrors.NOT_WAITING);
  }
}
