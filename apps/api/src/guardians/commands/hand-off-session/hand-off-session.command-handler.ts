import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { KeyedHashPort } from '../../../locks/infrastructure/keyed-hash.port';
import { KEYED_HASH } from '../../../locks/locks.di-tokens';
import { isHandOffFor } from '../../application/hand-off-code.factory';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import type { GuardianDeviceRepositoryPort } from '../../database/guardian-device.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_DEVICE_REPOSITORY, GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { HandOffSessionCommand } from './hand-off-session.command';

/**
 * Seats the app a guardian put on their Home Screen. iOS gives it none of
 * Safari's cookies, so it opens with a signed code that Safari was handed.
 */
@CommandHandler(HandOffSessionCommand)
export class HandOffSessionCommandHandler implements ICommandHandler<HandOffSessionCommand, void> {
  constructor(
    @Inject(KEYED_HASH) private readonly hashes: KeyedHashPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(GUARDIAN_DEVICE_REPOSITORY) private readonly devices: GuardianDeviceRepositoryPort,
  ) {}

  async execute({ guardianId, code, seat }: HandOffSessionCommand): Promise<void> {
    const isGood = isHandOffFor(this.hashes, { guardianId, code, now: new Date() });
    if (!isGood || (await this.guardians.findOne(guardianId)).isNone()) {
      throw new AppError(GuardianErrors.SIGNED_OUT);
    }
    await this.devices.seat(guardianId, seat);
  }
}
