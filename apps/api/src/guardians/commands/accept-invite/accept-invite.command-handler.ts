import { AppError } from '@dopaminita/backend-core';
import type { AggregateID } from '@dopaminita/backend-ddd';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { hashSecret } from '../../../locks/domain/secret.factory';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { AcceptInviteCommand } from './accept-invite.command';

/**
 * Seats this browser as the guardian the link was made for, and uses the link
 * up. An owner who opens it where they are signed in is turned away: that
 * browser would be giving itself PINs.
 */
@CommandHandler(AcceptInviteCommand)
export class AcceptInviteCommandHandler
  implements ICommandHandler<AcceptInviteCommand, AggregateID>
{
  constructor(@Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort) {}

  async execute({ token, locale, userId, seat }: AcceptInviteCommand): Promise<AggregateID> {
    const now = new Date();
    const used = await this.guardians.useInvite(hashSecret(token), seat, (guardian) => {
      if (!guardian.isInviteOpen(now)) throw new AppError(GuardianErrors.INVITE_EXPIRED);
      if (guardian.ownerId === userId) throw new AppError(GuardianErrors.OWN_GUARDIAN);
      guardian.accept(locale, now);
    });
    if (used.isNone()) throw new AppError(GuardianErrors.INVITE_INVALID);
    return used.unwrap().id;
  }
}
