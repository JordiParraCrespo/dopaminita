import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProfileModule } from '../profile/profile.module';
import { UsersModule } from '../users/user.module';
import { RememberFarewellDomainEventHandler } from './application/event-handlers/remember-farewell.domain-event-handler';
import { DeleteAccountCommandHandler } from './commands/delete-account/delete-account.command-handler';
import { DeleteAccountHttpController } from './commands/delete-account/delete-account.http.controller';
import { FarewellOrmEntity } from './database/farewell.orm-entity';
import { FarewellRepository } from './database/farewell.repository';
import { FAREWELL_REPOSITORY } from './farewell.di-tokens';
import { GetFarewellHttpController } from './queries/get-farewell/get-farewell.http.controller';
import { GetFarewellQueryHandler } from './queries/get-farewell/get-farewell.query-handler';

/**
 * Leaving for good. A module of its own because it needs both the account and
 * the notifications, and the notifications already need the account.
 */
@Module({
  imports: [
    CqrsModule,
    TypeOrmModule.forFeature([FarewellOrmEntity]),
    UsersModule,
    ProfileModule,
    NotificationsModule,
  ],
  controllers: [DeleteAccountHttpController, GetFarewellHttpController],
  providers: [
    DeleteAccountCommandHandler,
    GetFarewellQueryHandler,
    RememberFarewellDomainEventHandler,
    { provide: FAREWELL_REPOSITORY, useClass: FarewellRepository },
  ],
})
export class FarewellModule {}
