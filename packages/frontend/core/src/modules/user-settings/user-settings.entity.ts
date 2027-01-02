import type { Locale, Theme } from '@dopaminita/shared/schemas/profile';

/** How a person wants every screen of theirs: its theme and its language. */
export class UserSettingsEntity {
  constructor(
    public readonly userId: string,
    public readonly theme: Theme,
    public readonly locale: Locale,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}
