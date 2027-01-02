'use client';

import type { UpdateUserSettingsDto } from '@dopaminita/shared/schemas/profile';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UserSettingsEntity } from '../modules/user-settings/user-settings.entity';
import { useDopaminitaApp } from './context';
import { type EntityQueryOptions, useEntityQuery } from './entity-query';
import { type HookMutationOptions, withCacheOnSuccess } from './mutations';
import { userSettingsKeys } from './query-keys';

export { userSettingsKeys };

export function useUserSettings(options?: EntityQueryOptions<UserSettingsEntity>) {
  const app = useDopaminitaApp();

  return useEntityQuery({
    queryKey: userSettingsKeys.me(),
    queryFn: () => app.userSettings.get(),
    ...options,
  });
}

/**
 * Saves the preferences named, and only those. The endpoint replaces the whole
 * document, so what is stored is read first and the change laid over it: the
 * copy on screen may be older, and sending it would put back a preference
 * changed on another device since.
 */
export function useUpdateUserSettings(
  options?: HookMutationOptions<UserSettingsEntity, Error, Partial<UpdateUserSettingsDto>>,
) {
  const app = useDopaminitaApp();
  const queryClient = useQueryClient();

  return useMutation({
    // One after the other: a theme and a language chosen in a row would both
    // read the old document, and the second save would undo the first.
    scope: { id: 'user-settings' },
    mutationFn: async (change: Partial<UpdateUserSettingsDto>) => {
      const { theme, locale } = await app.userSettings.get();
      return app.userSettings.update({ theme, locale, ...change });
    },
    ...withCacheOnSuccess(options, async (settings) => {
      // A read that left before the write would land on top of its answer.
      await queryClient.cancelQueries({ queryKey: userSettingsKeys.me() });
      queryClient.setQueryData(userSettingsKeys.me(), settings);
    }),
  });
}
