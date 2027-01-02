import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { GuardianRepositoryPort } from '../../../guardians/database/guardian.repository.port';
import { GuardianErrors } from '../../../guardians/domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../../guardians/guardians.di-tokens';
import type { KeyedHashPort } from '../../../locks/infrastructure/keyed-hash.port';
import { KEYED_HASH } from '../../../locks/locks.di-tokens';
import type { RequestRepositoryPort } from '../../database/request.repository.port';
import { pinText } from '../../domain/pin.factory';
import { RequestErrors } from '../../domain/request.errors';
import { REQUEST_REPOSITORY } from '../../requests.di-tokens';
import { ApproveRequestCommand } from './approve-request.command';

/** A guardian says yes. A second time replaces the PIN they gave before. */
@CommandHandler(ApproveRequestCommand)
export class ApproveRequestCommandHandler implements ICommandHandler<ApproveRequestCommand, void> {
  constructor(
    @Inject(REQUEST_REPOSITORY) private readonly requests: RequestRepositoryPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(KEYED_HASH) private readonly hashes: KeyedHashPort,
  ) {}

  async execute({ guardianId, requestId, pin, now }: ApproveRequestCommand): Promise<void> {
    const guardian = await this.guardians.findOne(guardianId);
    if (guardian.isNone()) throw new AppError(GuardianErrors.NOT_FOUND);
    const { ownerId, name, character } = guardian.unwrap();
    const pinHash = this.hashes.digest('pin', pinText(requestId, guardianId, pin));
    let approved = false;
    const request = await this.requests.edit({ id: requestId, ownerId }, (found) => {
      approved = found.approve({ id: guardianId, name, character }, pinHash, now);
    });
    if (request.isNone()) throw new AppError(RequestErrors.NOT_FOUND);
    if (!approved) throw new AppError(RequestErrors.NOT_WAITING);
  }
}
