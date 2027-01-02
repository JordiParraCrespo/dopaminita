import { Module, type Provider } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LocksModule } from '../locks/locks.module';
import { QueueModule } from '../queue/queue.module';
import { UsersModule } from '../users/user.module';
import { AcceptInviteCommandHandler } from './commands/accept-invite/accept-invite.command-handler';
import { AcceptInviteHttpController } from './commands/accept-invite/accept-invite.http.controller';
import { ArriveGuardianCommandHandler } from './commands/arrive-guardian/arrive-guardian.command-handler';
import { EmailNewLinkCommandHandler } from './commands/email-new-link/email-new-link.command-handler';
import { EmailNewLinkHttpController } from './commands/email-new-link/email-new-link.http.controller';
import { ForgetPushCommandHandler } from './commands/forget-push/forget-push.command-handler';
import { ForgetPushHttpController } from './commands/forget-push/forget-push.http.controller';
import { HandOffSessionCommandHandler } from './commands/hand-off-session/hand-off-session.command-handler';
import { HandOffSessionHttpController } from './commands/hand-off-session/hand-off-session.http.controller';
import { HandOverKeysCommandHandler } from './commands/hand-over-keys/hand-over-keys.command-handler';
import { HandOverKeysHttpController } from './commands/hand-over-keys/hand-over-keys.http.controller';
import { InviteGuardianCommandHandler } from './commands/invite-guardian/invite-guardian.command-handler';
import { InviteGuardianHttpController } from './commands/invite-guardian/invite-guardian.http.controller';
import { RemoveGuardianCommandHandler } from './commands/remove-guardian/remove-guardian.command-handler';
import { RemoveGuardianHttpController } from './commands/remove-guardian/remove-guardian.http.controller';
import { RenewInviteCommandHandler } from './commands/renew-invite/renew-invite.command-handler';
import { RenewInviteHttpController } from './commands/renew-invite/renew-invite.http.controller';
import { ResignGuardianCommandHandler } from './commands/resign-guardian/resign-guardian.command-handler';
import { ResignGuardianHttpController } from './commands/resign-guardian/resign-guardian.http.controller';
import { SavePushCommandHandler } from './commands/save-push/save-push.command-handler';
import { SavePushHttpController } from './commands/save-push/save-push.http.controller';
import { UpdateGuardianCommandHandler } from './commands/update-guardian/update-guardian.command-handler';
import { UpdateGuardianHttpController } from './commands/update-guardian/update-guardian.http.controller';
import { UpdateOwnGuardianCommandHandler } from './commands/update-own-guardian/update-own-guardian.command-handler';
import { UpdateOwnGuardianHttpController } from './commands/update-own-guardian/update-own-guardian.http.controller';
import { GuardianOrmEntity } from './database/guardian.orm-entity';
import { GuardianRepository } from './database/guardian.repository';
import { GuardianDeviceOrmEntity } from './database/guardian-device.orm-entity';
import { GuardianDeviceRepository } from './database/guardian-device.repository';
import { GuardianMapper } from './guardian.mapper';
import {
  GUARDIAN_DEVICE_REPOSITORY,
  GUARDIAN_MAIL,
  GUARDIAN_REPOSITORY,
} from './guardians.di-tokens';
import { GuardianGuard } from './guards/guardian.guard';
import { GuardianMailAdapter } from './infrastructure/guardian-mail.adapter';
import { GetManifestHttpController } from './queries/get-manifest/get-manifest.http.controller';
import { GetManifestQueryHandler } from './queries/get-manifest/get-manifest.query-handler';
import { PreviewInviteHttpController } from './queries/preview-invite/preview-invite.http.controller';
import { PreviewInviteQueryHandler } from './queries/preview-invite/preview-invite.query-handler';

const httpControllers = [
  InviteGuardianHttpController,
  RenewInviteHttpController,
  UpdateGuardianHttpController,
  RemoveGuardianHttpController,
  HandOverKeysHttpController,
  PreviewInviteHttpController,
  AcceptInviteHttpController,
  EmailNewLinkHttpController,
  GetManifestHttpController,
  HandOffSessionHttpController,
  SavePushHttpController,
  ForgetPushHttpController,
  UpdateOwnGuardianHttpController,
  ResignGuardianHttpController,
];

const handlers: Provider[] = [
  AcceptInviteCommandHandler,
  ArriveGuardianCommandHandler,
  EmailNewLinkCommandHandler,
  ForgetPushCommandHandler,
  HandOffSessionCommandHandler,
  HandOverKeysCommandHandler,
  InviteGuardianCommandHandler,
  RemoveGuardianCommandHandler,
  RenewInviteCommandHandler,
  ResignGuardianCommandHandler,
  SavePushCommandHandler,
  UpdateGuardianCommandHandler,
  UpdateOwnGuardianCommandHandler,
  GetManifestQueryHandler,
  PreviewInviteQueryHandler,
];

const adapters: Provider[] = [
  { provide: GUARDIAN_REPOSITORY, useClass: GuardianRepository },
  { provide: GUARDIAN_DEVICE_REPOSITORY, useClass: GuardianDeviceRepository },
  { provide: GUARDIAN_MAIL, useClass: GuardianMailAdapter },
];

/**
 * The people who hold the keys. They have no account: a link seats one browser
 * as the guardian, and its cookie is what every `guardian/:guardianId` route
 * asks for.
 */
@Module({
  imports: [
    CqrsModule,
    LocksModule,
    UsersModule,
    QueueModule,
    TypeOrmModule.forFeature([GuardianOrmEntity, GuardianDeviceOrmEntity]),
  ],
  controllers: httpControllers,
  providers: [...handlers, ...adapters, GuardianMapper, GuardianGuard],
  exports: [GUARDIAN_REPOSITORY, GUARDIAN_DEVICE_REPOSITORY, GUARDIAN_MAIL, GuardianGuard],
})
export class GuardiansModule {}
