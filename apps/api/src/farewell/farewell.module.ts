import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProfileModule } from '../profile/profile.module';
import { UsersModule } from '../users/user.module';
import { DeleteAccountCommandHandler } from './commands/delete-account/delete-account.command-handler';
import { DeleteAccountHttpController } from './commands/delete-account/delete-account.http.controller';

/**
 * Leaving for good. A module of its own because it needs both the account and
 * the notifications, and the notifications already need the account.
 */
@Module({
  imports: [CqrsModule, UsersModule, ProfileModule, NotificationsModule],
  controllers: [DeleteAccountHttpController],
  providers: [DeleteAccountCommandHandler],
})
export class FarewellModule {}
