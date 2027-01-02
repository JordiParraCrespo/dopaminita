import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { hashSecret } from '../../../locks/domain/secret.factory';
import type { UserRepositoryPort } from '../../../users/database/user.repository.port';
import { USER_REPOSITORY } from '../../../users/user.di-tokens';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import type { InvitePreviewResponseDto } from '../../dtos/invite.response.dto';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { PreviewInviteQuery } from './preview-invite.query';

@QueryHandler(PreviewInviteQuery)
export class PreviewInviteQueryHandler
  implements IQueryHandler<PreviewInviteQuery, InvitePreviewResponseDto>
{
  constructor(
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
  ) {}

  async execute({ token }: PreviewInviteQuery): Promise<InvitePreviewResponseDto> {
    const found = await this.guardians.findByInvite(hashSecret(token));
    if (found.isNone()) throw new AppError(GuardianErrors.INVITE_INVALID);
    const guardian = found.unwrap();
    const expiresAt = guardian.inviteExpiresAt;
    if (!expiresAt || !guardian.isInviteOpen(new Date())) {
      throw new AppError(GuardianErrors.INVITE_EXPIRED);
    }
    const owner = await this.users.findOneById(guardian.ownerId);
    if (owner.isNone()) throw new AppError(GuardianErrors.INVITE_INVALID);
    return {
      ownerName: owner.unwrap().firstName,
      name: guardian.name,
      character: guardian.character,
      expiresAt,
    };
  }
}
