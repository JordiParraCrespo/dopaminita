import { Module, type Provider } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GuardiansModule } from '../guardians/guardians.module';
import { LocksModule } from '../locks/locks.module';
import { LockTurnedDomainEventHandler } from './application/event-handlers/lock-turned.domain-event-handler';
import { ApproveRequestCommandHandler } from './commands/approve-request/approve-request.command-handler';
import { ApproveRequestHttpController } from './commands/approve-request/approve-request.http.controller';
import { CancelRequestCommandHandler } from './commands/cancel-request/cancel-request.command-handler';
import { CancelRequestHttpController } from './commands/cancel-request/cancel-request.http.controller';
import { CloseRequestCommandHandler } from './commands/close-request/close-request.command-handler';
import { CloseRequestHttpController } from './commands/close-request/close-request.http.controller';
import { CreateRequestCommandHandler } from './commands/create-request/create-request.command-handler';
import { CreateRequestHttpController } from './commands/create-request/create-request.http.controller';
import { DeclineRequestCommandHandler } from './commands/decline-request/decline-request.command-handler';
import { DeclineRequestHttpController } from './commands/decline-request/decline-request.http.controller';
import { NudgeRequestCommandHandler } from './commands/nudge-request/nudge-request.command-handler';
import { NudgeRequestHttpController } from './commands/nudge-request/nudge-request.http.controller';
import { OpenRequestCommandHandler } from './commands/open-request/open-request.command-handler';
import { OpenRequestHttpController } from './commands/open-request/open-request.http.controller';
import { RequestOrmEntity } from './database/request.orm-entity';
import { RequestRepository } from './database/request.repository';
import { RequestAnswerOrmEntity } from './database/request-answer.orm-entity';
import { RequestMapper } from './request.mapper';
import { REQUEST_REPOSITORY } from './requests.di-tokens';

const httpControllers = [
  CreateRequestHttpController,
  OpenRequestHttpController,
  NudgeRequestHttpController,
  CancelRequestHttpController,
  CloseRequestHttpController,
  ApproveRequestHttpController,
  DeclineRequestHttpController,
];

const commandHandlers: Provider[] = [
  CreateRequestCommandHandler,
  OpenRequestCommandHandler,
  NudgeRequestCommandHandler,
  CancelRequestCommandHandler,
  CloseRequestCommandHandler,
  ApproveRequestCommandHandler,
  DeclineRequestCommandHandler,
];

/** Asking the guardians, their answers, and the PIN that opens what was asked for. */
@Module({
  imports: [
    CqrsModule,
    LocksModule,
    GuardiansModule,
    TypeOrmModule.forFeature([RequestOrmEntity, RequestAnswerOrmEntity]),
  ],
  controllers: httpControllers,
  providers: [
    ...commandHandlers,
    { provide: REQUEST_REPOSITORY, useClass: RequestRepository },
    RequestMapper,
    LockTurnedDomainEventHandler,
  ],
  exports: [REQUEST_REPOSITORY],
})
export class RequestsModule {}
