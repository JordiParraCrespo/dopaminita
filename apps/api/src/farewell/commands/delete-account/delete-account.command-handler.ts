import { AppError } from '@dopaminita/backend-core';
import { Inject } from '@nestjs/common';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import type { FarewellPort } from '../../../notifications/application/farewell.port';
import { FAREWELL } from '../../../notifications/notifications.di-tokens';
import { ProfileErrors } from '../../../profile/domain/profile.errors';
import type { ProfileAuthPort } from '../../../profile/infrastructure/profile-auth.port';
import { PROFILE_AUTH } from '../../../profile/profile.di-tokens';
import type { UserRepositoryPort } from '../../../users/database/user.repository.port';
import { USER_REPOSITORY } from '../../../users/user.di-tokens';
import { DeleteAccountCommand } from './delete-account.command';

/**
 * Deletes the caller's account and all that hangs from it. It needs no PIN:
 * nobody may be kept from leaving. The guardians hear of it, as they do of
 * every other way out.
 */
@CommandHandler(DeleteAccountCommand)
export class DeleteAccountCommandHandler implements ICommandHandler<DeleteAccountCommand, void> {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(PROFILE_AUTH) private readonly profileAuth: ProfileAuthPort,
    @Inject(FAREWELL) private readonly farewell: FarewellPort,
  ) {}

  async execute({ headers, userId, password }: DeleteAccountCommand): Promise<void> {
    const found = await this.users.findOneById(userId);
    if (found.isNone()) throw new AppError(ProfileErrors.NOT_FOUND);
    const user = found.unwrap();
    if (user.hasPassword) {
      if (!password) throw new AppError(ProfileErrors.INCORRECT_PASSWORD);
      await this.profileAuth.confirmPassword(headers, password);
    }

    const tellGuardians = await this.farewell.prepare(userId);
    user.delete();
    await this.users.delete(user);
    await tellGuardians();
  }
}
