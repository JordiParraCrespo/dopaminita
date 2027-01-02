import { useEffect, useState } from 'react';
import { onAccessChange, withoutAccess, worksInIncognito } from '@/runtime/access';

export interface Doorways {
  /** The sites where Chrome shows its own error page, because it does not let us in. */
  readonly noAccess: readonly string[];
  readonly incognito: boolean;
}

/** Where Chrome lets Dopaminita stand. Syncs with: the extension's permissions. Null until it is known. */
export function useDoorways(domains: readonly string[]): Doorways | null {
  const [doorways, setDoorways] = useState<Doorways | null>(null);
  const key = domains.join(' ');

  useEffect(() => {
    let isLive = true;
    const look = async () => {
      const [noAccess, incognito] = await Promise.all([
        withoutAccess(key ? key.split(' ') : []),
        worksInIncognito(),
      ]);
      if (isLive) setDoorways({ noAccess, incognito });
    };
    void look();
    const stop = onAccessChange(() => void look());
    return () => {
      isLive = false;
      stop();
    };
  }, [key]);

  return doorways;
}
