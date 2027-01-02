import { I18nService } from '@dopaminita/backend-i18n';
import { Inject } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { KeyedHashPort } from '../../../locks/infrastructure/keyed-hash.port';
import { KEYED_HASH } from '../../../locks/locks.di-tokens';
import type { UserRepositoryPort } from '../../../users/database/user.repository.port';
import { USER_REPOSITORY } from '../../../users/user.di-tokens';
import type { WebAppManifestDto } from '../../dtos/manifest.response.dto';
import { GetManifestQuery } from './get-manifest.query';

/** Time enough to add the page to the Home Screen days after opening it. */
const CODE_DAYS = 30;

/**
 * The web app manifest of one guardian's page. Its `start_url` carries the code
 * the installed app sets itself up with, so it is made for the guardian who asks.
 */
@QueryHandler(GetManifestQuery)
export class GetManifestQueryHandler implements IQueryHandler<GetManifestQuery, WebAppManifestDto> {
  constructor(
    @Inject(KEYED_HASH) private readonly hashes: KeyedHashPort,
    @Inject(USER_REPOSITORY) private readonly users: UserRepositoryPort,
    private readonly i18n: I18nService,
  ) {}

  async execute({ guardian }: GetManifestQuery): Promise<WebAppManifestDto> {
    const until = new Date(Date.now() + CODE_DAYS * 24 * 60 * 60 * 1000);
    const code = this.hashes.sign('guardian-hand-off', guardian.id, until);
    const owner = (await this.users.findOneById(guardian.ownerId))
      .map((user) => user.firstName)
      .unwrapOr('');
    const t = this.i18n.for(guardian.locale);
    return {
      id: `/g/${guardian.id}`,
      name: t.t('guardian.app.name', { owner }),
      short_name: t.t('guardian.app.shortName', { owner }),
      start_url: `/g/${guardian.id}?from=${encodeURIComponent(code)}`,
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
