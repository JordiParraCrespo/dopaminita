import { Card } from '@dopaminita/design-system-web';
import type { LockEntity, RequestEntity } from '@dopaminita/frontend-consumer';
import {
  useCancelRequest,
  useLock,
  useNudgeGuardians,
  useOpenRequest,
} from '@dopaminita/frontend-consumer/react';
import { useLockNow, WaitingCard } from '@dopaminita/frontend-web';
import { guardianPageUrl } from '@/features/locks/lib/guardian-page';

/** The request that waits for its PIN, if one does. */
export function WaitingRequest() {
  const { data: lock } = useLock();
  const request = lock?.request;
  if (!lock || !request?.isWaiting) return null;

  // One card each, or the next would start with what went wrong with the last.
  return <Waiting key={request.id} lock={lock} request={request} />;
}

function Waiting({ lock, request }: { lock: LockEntity; request: RequestEntity }) {
  const now = useLockNow(lock);
  const open = useOpenRequest();
  const nudge = useNudgeGuardians();
  const cancel = useCancelRequest();
  const { id: requestId } = request;

  return (
    <Card size="lg" className="mt-3 w-full max-w-xl">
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
    </Card>
  );
}
