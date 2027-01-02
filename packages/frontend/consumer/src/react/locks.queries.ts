'use client';

import {
  type EntityQueryOptions,
  type HookMutationOptions,
  shareEntities,
  useEntityQuery,
  useSteadyError,
  withCacheOnSuccess,
} from '@dopaminita/frontend-core/react';
import type { UpdateGuardianInput } from '@dopaminita/shared/schemas/guardian';
import type { UpdateBlockInput } from '@dopaminita/shared/schemas/lock';
import {
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import type { ActivityEntity, ActivityPage } from '../modules/locks/activity.entity';
import type { LockEntity } from '../modules/locks/lock.entity';
import type { InviteLink, NewBlock, NewGuardian, NewRequest } from '../modules/locks/locks.types';
import { useConsumerApp } from './context';

export const locksKeys = {
  all: ['locks'] as const,
  current: () => [...locksKeys.all, 'current'] as const,
  activity: () => [...locksKeys.all, 'activity'] as const,
};

/** While a guardian may answer any second, or after a try that failed, and while nothing is going on. */
export const LOCK_POLL = { waiting: 4_000, quiet: 30_000 } as const;

/** Often while somebody is about to answer: a request, or an invitation the setup waits for. */
export function lockPollInterval(lock: LockEntity | undefined, error: Error | null = null): number {
  const isSettingUp = lock && !lock.isOn && lock.guardians.some(({ hasJoined }) => !hasJoined);
  return error || lock?.request?.isWaiting || isSettingUp ? LOCK_POLL.waiting : LOCK_POLL.quiet;
}

/** The lock, kept fresh: the other side of it moves on somebody else's phone. */
export function useLock(options?: EntityQueryOptions<LockEntity>) {
  const app = useConsumerApp();

  return useEntityQuery({
    queryKey: locksKeys.current(),
    queryFn: () => app.locks.get(),
    refetchInterval: (query) => lockPollInterval(query.state.data, query.state.error),
    staleTime: 0,
    ...options,
  });
}

const storyOf = (pages: readonly ActivityPage[]): ActivityEntity[] =>
  pages.flatMap((page) => page.items).reverse();

/** What happened, oldest first, as a chat tells it. Each page is the one before. */
export function useLockActivity() {
  const app = useConsumerApp();
  const queryClient = useQueryClient();

  const story = useInfiniteQuery({
    queryKey: locksKeys.activity(),
    queryFn: ({ pageParam }) => app.locks.listActivity(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (page) => page.before,
    // What a guardian answers is a line of it, so it keeps the lock's pace. Every
    // page is asked for again, so the more there are, the less often: the API
    // only answers so many a minute.
    refetchInterval: (query) =>
      lockPollInterval(
        queryClient.getQueryData<LockEntity>(locksKeys.current()),
        query.state.error,
      ) * (query.state.data?.pages.length ?? 1),
    structuralSharing: shareEntities,
    staleTime: 0,
    select: ({ pages }) => storyOf(pages),
  });
  return useSteadyError(story, locksKeys.activity());
}

/** Every write can add a line to the story, so both reads are asked again. */
function refetchLock(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: locksKeys.all });
}

function useLockWrite<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options?: HookMutationOptions<TData, Error, TVariables>,
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    ...withCacheOnSuccess(options, () => refetchLock(queryClient)),
    onError: (...args) => {
      // A refusal is news too: somebody moved the lock since this screen read it.
      void refetchLock(queryClient);
      return options?.onError?.(...args);
    },
  });
}

type Write<TVariables, TData = void> = HookMutationOptions<TData, Error, TVariables>;

export function useHandOverKeys(options?: Write<void>) {
  const { locks } = useConsumerApp();
  return useLockWrite(() => locks.handOver(), options);
}

export function useTurnOffLock(options?: Write<void>) {
  const { locks } = useConsumerApp();
  return useLockWrite(() => locks.turnOff(), options);
}

export function useAddBlock(options?: Write<NewBlock>) {
  const { locks } = useConsumerApp();
  return useLockWrite((block: NewBlock) => locks.addBlock(block), options);
}

export type BlockChange = { id: string } & UpdateBlockInput;

export function useUpdateBlock(options?: Write<BlockChange>) {
  const { locks } = useConsumerApp();
  return useLockWrite(({ id, ...change }: BlockChange) => locks.updateBlock(id, change), options);
}

export function useRemoveBlock(options?: Write<string>) {
  const { locks } = useConsumerApp();
  return useLockWrite((id: string) => locks.removeBlock(id), options);
}

export function useInviteGuardian(options?: Write<NewGuardian, InviteLink>) {
  const { locks } = useConsumerApp();
  return useLockWrite((guardian: NewGuardian) => locks.inviteGuardian(guardian), options);
}

export function useRenewInvite(options?: Write<string, InviteLink>) {
  const { locks } = useConsumerApp();
  return useLockWrite((id: string) => locks.renewInvite(id), options);
}

export type GuardianChange = { id: string } & UpdateGuardianInput;

export function useUpdateGuardian(options?: Write<GuardianChange>) {
  const { locks } = useConsumerApp();
  return useLockWrite(
    ({ id, ...change }: GuardianChange) => locks.updateGuardian(id, change),
    options,
  );
}

export function useRemoveGuardian(options?: Write<string>) {
  const { locks } = useConsumerApp();
  return useLockWrite((id: string) => locks.removeGuardian(id), options);
}

export function useAskGuardians(options?: Write<NewRequest, string>) {
  const { locks } = useConsumerApp();
  return useLockWrite((request: NewRequest) => locks.ask(request), options);
}

export interface PinTry {
  requestId: string;
  /** Left out once the request may open on its own. */
  pin?: string;
}

export function useOpenRequest(options?: Write<PinTry>) {
  const { locks } = useConsumerApp();
  return useLockWrite(
    ({ requestId, pin }: PinTry) =>
      pin === undefined ? locks.openAlone(requestId) : locks.openWithPin(requestId, pin),
    options,
  );
}

export function useNudgeGuardians(options?: Write<string>) {
  const { locks } = useConsumerApp();
  return useLockWrite((requestId: string) => locks.nudge(requestId), options);
}

export function useCancelRequest(options?: Write<string>) {
  const { locks } = useConsumerApp();
  return useLockWrite((requestId: string) => locks.cancel(requestId), options);
}

export function useCloseRequest(options?: Write<string>) {
  const { locks } = useConsumerApp();
  return useLockWrite((requestId: string) => locks.close(requestId), options);
}

export function useRemoveDevice(options?: Write<string>) {
  const { locks } = useConsumerApp();
  return useLockWrite((id: string) => locks.removeDevice(id), options);
}

/** Said by the page Chrome opens after an uninstall. Nobody is signed in there. */
export function useSayGoodbye(options?: HookMutationOptions<void, Error, string>) {
  const { locks } = useConsumerApp();
  return useMutation({ mutationFn: (token: string) => locks.sayGoodbye(token), ...options });
}
