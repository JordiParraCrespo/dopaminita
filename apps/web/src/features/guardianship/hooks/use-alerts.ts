import { useForgetPush, useSavePush } from '@dopaminita/frontend-consumer/react';
import { useState } from 'react';
import { pushReadiness, subscribeToPush } from '@/features/guardianship/lib/push';

/** Turns this browser's notifications on and off for one guardian. */
export function useAlerts(guardianId: string, serverKey: string | null) {
  const save = useSavePush(guardianId);
  const forget = useForgetPush(guardianId);
  const [readiness, setReadiness] = useState(() => pushReadiness());
  const [isAsking, setAsking] = useState(false);
  const [hasFailed, setFailed] = useState(false);

  const turnOn = async () => {
    if (!serverKey) return;
    setAsking(true);
    setFailed(false);
    try {
      const subscription = await subscribeToPush(serverKey);
      if (subscription) await save.mutateAsync(subscription);
    } catch {
      setFailed(true);
    }
    setReadiness(pushReadiness());
    setAsking(false);
  };

  return {
    readiness: serverKey ? readiness : ('unsupported' as const),
    isPending: isAsking || forget.isPending,
    hasFailed: hasFailed || forget.isError,
    turnOn,
    turnOff: () => forget.mutate(),
  };
}
