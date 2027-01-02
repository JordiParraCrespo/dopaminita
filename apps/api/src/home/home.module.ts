import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ActivityModule } from '../activity/activity.module';
import { DevicesModule } from '../devices/devices.module';
import { GuardiansModule } from '../guardians/guardians.module';
import { LocksModule } from '../locks/locks.module';
import { RequestsModule } from '../requests/requests.module';
import { UsersModule } from '../users/user.module';
import { GetGuardianPageHttpController } from './queries/get-guardian-page/get-guardian-page.http.controller';
import { GetGuardianPageQueryHandler } from './queries/get-guardian-page/get-guardian-page.query-handler';
import { GetLockHttpController } from './queries/get-lock/get-lock.http.controller';
import { GetLockQueryHandler } from './queries/get-lock/get-lock.query-handler';

/**
 * What a screen shows, in one answer. The owner's three apps and the guardians'
 * page ask for it every few seconds, so it changes nothing.
 */
@Module({
  imports: [
    CqrsModule,
    LocksModule,
    GuardiansModule,
    RequestsModule,
    DevicesModule,
    ActivityModule,
    UsersModule,
  ],
  controllers: [GetLockHttpController, GetGuardianPageHttpController],
  providers: [GetLockQueryHandler, GetGuardianPageQueryHandler],
})
export class HomeModule {}
