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
 * Seats this browser as the guardian the link was made for. The link stays good
 * until the browser comes back with its cookie (`ArriveGuardianCommand`). An
 * owner who opens it where they are signed in is turned away: that browser would
 * be giving itself PINs.
 */
@CommandHandler(AcceptInviteCommand)
export class AcceptInviteCommandHandler
  implements ICommandHandler<AcceptInviteCommand, AggregateID>
{
  constructor(@Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort) {}

  async execute({ token, locale, userId, seat }: AcceptInviteCommand): Promise<AggregateID> {
    const now = new Date();
    const seated = await this.guardians.seatInvited(hashSecret(token), seat, (guardian) => {
      if (!guardian.isInviteOpen(now)) throw new AppError(GuardianErrors.INVITE_EXPIRED);
      if (guardian.ownerId === userId) throw new AppError(GuardianErrors.OWN_GUARDIAN);
      guardian.updateSelf({ locale });
    });
    if (seated.isNone()) throw new AppError(GuardianErrors.INVITE_INVALID);
    return seated.unwrap().id;
  }
}
