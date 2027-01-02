import { I18nService } from '@dopaminita/backend-i18n';
import { Inject, Injectable } from '@nestjs/common';
import type { UserSettingsRepositoryPort } from '../database/user-settings.repository.port';
import { USER_SETTINGS_REPOSITORY } from '../profile.di-tokens';
import type { LocaleResolverPort } from './locale-resolver.port';

@Injectable()
export class LocaleResolver implements LocaleResolverPort {
  constructor(
    private readonly i18n: I18nService,
    @Inject(USER_SETTINGS_REPOSITORY)
    private readonly settings: UserSettingsRepositoryPort,
  ) {}

  async resolve(userId: string | null, spoken: string | null): Promise<string> {
    const saved = userId ? (await this.settings.findOneById(userId)).into() : undefined;
    return this.i18n.negotiate(saved?.locale, spoken);
  }
}
