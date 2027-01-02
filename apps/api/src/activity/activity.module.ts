import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ACTIVITY_REPOSITORY } from './activity.di-tokens';
import { RecordActivityDomainEventHandler } from './application/event-handlers/record-activity.domain-event-handler';
import { ActivityOrmEntity } from './database/activity.orm-entity';
import { ActivityRepository } from './database/activity.repository';
import { ListActivityHttpController } from './queries/list-activity/list-activity.http.controller';
import { ListActivityQueryHandler } from './queries/list-activity/list-activity.query-handler';

/** What happened to a lock, told to its owner and its guardians alike. */
@Module({
  imports: [CqrsModule, TypeOrmModule.forFeature([ActivityOrmEntity])],
  controllers: [ListActivityHttpController],
  providers: [
    ListActivityQueryHandler,
    RecordActivityDomainEventHandler,
    { provide: ACTIVITY_REPOSITORY, useClass: ActivityRepository },
  ],
  exports: [ACTIVITY_REPOSITORY],
})
export class ActivityModule {}
