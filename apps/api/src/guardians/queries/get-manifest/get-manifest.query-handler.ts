import { AppError } from '@dopaminita/backend-core';
import { I18nService } from '@dopaminita/backend-i18n';
import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { KeyedHashPort } from '../../../locks/infrastructure/keyed-hash.port';
import { KEYED_HASH } from '../../../locks/locks.di-tokens';
import type { UserRepositoryPort } from '../../../users/database/user.repository.port';
import { USER_REPOSITORY } from '../../../users/user.di-tokens';
import type { GuardianRepositoryPort } from '../../database/guardian.repository.port';
import { GuardianErrors } from '../../domain/guardian.errors';
import { homeScreenPath } from '../../domain/guardian-link.factory';
import { HAND_OFF } from '../../domain/hand-off.factory';
import type { WebAppManifestDto } from '../../dtos/manifest.response.dto';
import { GUARDIAN_REPOSITORY } from '../../guardians.di-tokens';
import { GetManifestQuery } from './get-manifest.query';

/**
 * The web app manifest of one guardian's page. Its `start_url` carries the code
 * the installed app sets itself up with: the one it was asked for with, so that
 * a code which is about to expire does not get anybody a new one.
 */
@QueryHandler(GetManifestQuery)
export class GetManifestQueryHandler implements IQueryHandler<GetManifestQuery, WebAppManifestDto> {
  constructor(
    @Inject(KEYED_HASH) private readonly hashes: KeyedHashPort,
    @Inject(GUARDIAN_REPOSITORY) private readonly guardians: GuardianRepositoryPort,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    private readonly i18n: I18nService,
  ) {}

  async execute({ guardianId, code }: GetManifestQuery): Promise<WebAppManifestDto> {
    const signedFor = this.hashes.verify(HAND_OFF, code, new Date());
    if (signedFor !== guardianId) throw new AppError(GuardianErrors.SIGNED_OUT);
    const guardian = (await this.guardians.findOne(guardianId)).unwrapOr(null as never);
    if (!guardian) throw new AppError(GuardianErrors.SIGNED_OUT);
    const owner = (await this.users.findOneById(guardian.ownerId))
      .map((user) => user.firstName)
      .unwrapOr('');
    const t = this.i18n.for(guardian.locale);
    return {
      id: `/g/${guardian.id}`,
      name: t.t('guardian.app.name', { owner }),
      short_name: t.t('guardian.app.shortName', { owner }),
      start_url: homeScreenPath(guardian.id, code),
      scope: '/g/',
      display: 'standalone',
      background_color: '#181819',
      theme_color: '#181819',
      icons: [192, 512].map((size) => ({
        src: `/characters/${guardian.character}-icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: 'image/png',
        purpose: 'any maskable',
      })),
    };
  }
}
