import { useLock } from '@dopaminita/frontend-consumer/react';
import { SERVICE_KEYS } from '@dopaminita/shared/constants/lock';
import { useLockNow } from '@/features/locks/hooks/use-lock-now';
import { AppTile } from '@/features/locks/sections/app-tile';

/** The apps people usually want out of reach. */
export function AppPicker() {
  const { data: lock } = useLock();
  const now = useLockNow(lock);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {SERVICE_KEYS.map((service) => (
        <AppTile
          key={service}
          service={service}
          block={lock?.blocks.find((block) => block.service === service)}
          canRemove={lock?.isLoose(now) ?? false}
        />
      ))}
    </div>
  );
}
