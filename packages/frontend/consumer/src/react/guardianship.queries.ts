'use client';

import type { AppError } from '@dopaminita/frontend-core';
import {
  type EntityQueryOptions,
  type HookMutationOptions,
  useEntityQuery,
  withCacheOnSuccess,
} from '@dopaminita/frontend-core/react';
import type { GuardianLocale } from '@dopaminita/shared/constants/lock';
import type {
  PushSubscriptionInput,
  UpdateGuardianSelfInput,
} from '@dopaminita/shared/schemas/guardian';
import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  GivenPin,
  GuardianshipEntity,
  HomeScreenManifest,
  OwnGuardian,
} from '../modules/guardianship/guardianship.entity';
import { useConsumerApp } from './context';

export const guardianshipKeys = {
  all: ['guardianship'] as const,
  invite: (token: string) => [...guardianshipKeys.all, 'invite', token] as const,
  page: (guardianId: string) => [...guardianshipKeys.all, 'page', guardianId] as const,
  /** It has their plush on it, and is in their language. */
  manifest: ({ id, character, locale }: Partial<OwnGuardian>) =>
    [...guardianshipKeys.all, 'manifest', id, character, locale] as const,
};

/** Often while somebody waits for their answer, and after a try that failed. */
export const GUARDIANSHIP_POLL = { waiting: 5_000, quiet: 30_000 } as const;

/**
 * Never in a browser that holds no key, which stays so by itself. Any other
 * failure is a moment without an answer, and the page has to be there for the
 * next request.
 */
export function guardianshipPollInterval(
  page: GuardianshipEntity | undefined,
  error: Error | null,
): number | false {
  if ((error as AppError | null)?.code === 'GUARDIAN_006') return false;
  return error || page?.waiting ? GUARDIANSHIP_POLL.waiting : GUARDIANSHIP_POLL.quiet;
}

/** What an invitation says. `null` while the address has no token in it. */
export function useInvitePreview(token: string | null) {
  const app = useConsumerApp();

  return useQuery({
    queryKey: guardianshipKeys.invite(token ?? ''),
    queryFn: token ? () => app.guardianship.previewInvite(token) : skipToken,
    retry: false,
  });
}

export interface InviteAnswer {
  token: string;
  locale: GuardianLocale;
}

/** Answers the id of the guardian this browser became. */
export function useAcceptInvite(options?: HookMutationOptions<string, Error, InviteAnswer>) {
  const app = useConsumerApp();
  return useMutation({
    mutationFn: ({ token, locale }: InviteAnswer) => app.guardianship.acceptInvite(token, locale),
    ...options,
  });
}

export function useEmailNewLink(options?: HookMutationOptions<void, Error, string>) {
  const app = useConsumerApp();
  return useMutation({
    mutationFn: (guardianId: string) => app.guardianship.emailNewLink(guardianId),
    ...options,
  });
}

/**
 * The guardian's page. `handOff` is the code an installed page is opened with:
 * it has a cookie jar of its own, so the code is turned into a cookie first.
 * One that was used before changes nothing, because the cookie is there already.
 */
export function useGuardianship(
  guardianId: string,
  handOff?: string,
  options?: EntityQueryOptions<GuardianshipEntity>,
) {
  const app = useConsumerApp();

  return useEntityQuery({
    queryKey: guardianshipKeys.page(guardianId),
    queryFn: async () => {
      try {
        return await app.guardianship.get(guardianId);
      } catch (error) {
        if (!handOff) throw error;
        await app.guardianship.handOff(guardianId, handOff);
        return app.guardianship.get(guardianId);
      }
    },
    refetchInterval: (query) => guardianshipPollInterval(query.state.data, query.state.error),
    staleTime: 0,
    retry: false,
    ...options,
  });
}

/**
 * Where the manifest is that puts this page on a Home Screen. Its start address
 * lets whoever has it in, so it is not for the cache: `keep` puts it somewhere
 * else, and the cache is told where.
 */
export function useHomeScreenManifest(
  guardian: OwnGuardian | undefined,
  keep: (manifest: HomeScreenManifest) => string,
) {
  const app = useConsumerApp();

  return useQuery({
    queryKey: guardianshipKeys.manifest(guardian ?? {}),
    queryFn: guardian ? async () => keep(await app.guardianship.manifest(guardian.id)) : skipToken,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    // Without one, what is put on the Home Screen is a page that knows nobody.
    refetchInterval: ({ state }) => (state.data ? false : GUARDIANSHIP_POLL.quiet),
  });
}

function usePageWrite<TData, TVariables>(
  guardianId: string,
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: HookMutationOptions<TData, Error, TVariables>,
) {
  const queryClient = useQueryClient();
  const refetch = () =>
    queryClient.invalidateQueries({ queryKey: guardianshipKeys.page(guardianId) });

  return useMutation({
    mutationFn,
    ...withCacheOnSuccess(options, refetch),
    onError: (...args) => {
      // A refusal is news too: another guardian answered first, or the owner took it back.
      void refetch();
      return options?.onError?.(...args);
    },
  });
}

export function useGivePin(
  guardianId: string,
  options?: HookMutationOptions<GivenPin, Error, string>,
) {
  const { guardianship } = useConsumerApp();
  return usePageWrite(
    guardianId,
    (requestId: string) => guardianship.approve(guardianId, requestId),
    // The cache lets go of the PIN with the screen that shows it.
    { gcTime: 0, ...options },
  );
}

export interface Refusal {
  requestId: string;
  message: string;
}

export function useDeclineRequest(
  guardianId: string,
  options?: HookMutationOptions<void, Error, Refusal>,
) {
  const { guardianship } = useConsumerApp();
  return usePageWrite(
    guardianId,
    ({ requestId, message }: Refusal) => guardianship.decline(guardianId, requestId, message),
    options,
  );
}

export function useUpdateGuardianship(
  guardianId: string,
  options?: HookMutationOptions<void, Error, UpdateGuardianSelfInput>,
) {
  const { guardianship } = useConsumerApp();
  return usePageWrite(
    guardianId,
    (change: UpdateGuardianSelfInput) => guardianship.update(guardianId, change),
    options,
  );
}

export function useSavePush(
  guardianId: string,
  options?: HookMutationOptions<void, Error, PushSubscriptionInput>,
) {
  const { guardianship } = useConsumerApp();
  return usePageWrite(
    guardianId,
    (subscription: PushSubscriptionInput) => guardianship.savePush(guardianId, subscription),
    options,
  );
}

export function useForgetPush(
  guardianId: string,
  options?: HookMutationOptions<void, Error, void>,
) {
  const { guardianship } = useConsumerApp();
  return usePageWrite(guardianId, () => guardianship.forgetPush(guardianId), options);
}

/** Gives the key back. The page is over after it, so nothing is asked again. */
export function useResignGuardian(
  guardianId: string,
  options?: HookMutationOptions<void, Error, void>,
) {
  const { guardianship } = useConsumerApp();
  return useMutation({ mutationFn: () => guardianship.resign(guardianId), ...options });
}
