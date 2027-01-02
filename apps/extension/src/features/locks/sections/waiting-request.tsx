import type { LockEntity, RequestEntity } from '@dopaminita/frontend-consumer';
import {
  useCancelRequest,
  useNudgeGuardians,
  useOpenRequest,
} from '@dopaminita/frontend-consumer/react';
import { RequestSummary, WaitingCard } from '@dopaminita/frontend-web';
import { useOwnLock } from '@/features/locks/hooks/use-own-lock';
import { lockChanged } from '@/features/locks/lib/worker';
import { guardianPageUrl } from '@/lib/nav';

/** The request that waits for its PIN, whatever it was made for. */
export function WaitingRequest() {
  const { lock, now } = useOwnLock();
  const request = lock?.request;
  if (!lock || !request?.isWaiting) return null;

  // One card each, or the next would start with what went wrong with the last.
  return <Waiting key={request.id} lock={lock} request={request} now={now} />;
}

function Waiting({ lock, request, now }: { lock: LockEntity; request: RequestEntity; now: Date }) {
  const open = useOpenRequest({ onSuccess: lockChanged });
  const nudge = useNudgeGuardians();
  const cancel = useCancelRequest({ onSuccess: lockChanged });
  const { id: requestId } = request;

  return (
    <div className="flex flex-col gap-5">
      <RequestSummary request={request} />
      <WaitingCard
        request={request}
        holders={lock.holders}
        now={now}
        guardianUrl={guardianPageUrl}
        opening={open}
        nudging={nudge}
        cancelling={cancel}
        onTry={(pin) => open.mutateAsync({ requestId, pin })}
        onOpenAlone={() => open.mutate({ requestId })}
        onNudge={() => nudge.mutate(requestId)}
        onCancel={() => cancel.mutate(requestId)}
      />
    </div>
  );
}
