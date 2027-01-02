import { I18nService } from '@dopaminita/backend-i18n';
import { LOCK_LIMITS } from '@dopaminita/shared';
import { Inject } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { createSecret } from '../../../locks/domain/secret.factory';
import type { UserRepositoryPort } from '../../../users/database/user.repository.port';
import { USER_REPOSITORY } from '../../../users/user.di-tokens';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { inviteUrl } from '../../domain/guardian-link.factory';
import { GUARDIAN_MAIL, GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import type { GuardianMailPort } from '../../infrastructure/guardian-mail.port';
import { EmailNewLinkCommand } from './email-new-link.command';

/**
 * Lets a guardian back in on a new phone without asking the owner, by a link to
 * the address only the guardian could have given. It does nothing, and says
 * nothing, when there is no such guardian or no address: the caller may be
 * anyone. Asking again and again sends one message every few minutes.
 */
@CommandHandler(EmailNewLinkCommand)
export class EmailNewLinkCommandHandler implements ICommandHandler<EmailNewLinkCommand, void> {
  constructor(
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    @Inject(GUARDIAN_MAIL) private readonly mail: GuardianMailPort,
    private readonly i18n: I18nService,
    private readonly config: ConfigService,
  ) {}

  async execute({ guardianId }: EmailNewLinkCommand): Promise<void> {
    const now = new Date();
    const guardian = (await this.guardians.findOne(guardianId)).unwrapOr(null as never);
    if (!guardian?.isActive || !guardian.email) return;
    const wait = LOCK_LIMITS.NUDGE_MINUTES * 60_000;
    if (guardian.invitedAt && now.getTime() - guardian.invitedAt.getTime() < wait) return;
    const owner = (await this.users.findOneById(guardian.ownerId)).unwrapOr(null as never);
    if (!owner) return;
    const { token, hash } = createSecret();
    guardian.renewInvite(hash, now);
    await this.guardians.save(guardian);
    const t = this.i18n.for(guardian.locale);
    await this.mail.send({
      to: guardian.email,
      locale: guardian.locale,
      title: t.t('guardian.notes.link.title', { owner: owner.firstName }),
      body: t.t('guardian.notes.link.body', { owner: owner.firstName }),
      action: t.t('guardian.notes.link.action'),
      url: inviteUrl(this.config.getOrThrow('app.frontendUrl'), token),
    });
  }
}
