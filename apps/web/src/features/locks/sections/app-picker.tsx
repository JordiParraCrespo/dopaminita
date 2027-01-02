import { useLock } from '@dopaminita/frontend-consumer/react';
import { useLockNow } from '@dopaminita/frontend-web';
import { SERVICE_KEYS } from '@dopaminita/shared/constants/lock';
import { AppTile } from '@/features/locks/sections/app-tile';

/** The apps people usually want out of reach. */
export function AppPicker() {
  const { data: lock } = useLock();
  const now = useLockNow(lock);

  return (
    // By its own width: a dialog has room for two names side by side on any screen.
    <div className="@container">
      <div className="grid grid-cols-2 gap-2 @md:grid-cols-3">
        {SERVICE_KEYS.map((service) => (
          <AppTile
            key={service}
            service={service}
            block={lock?.blocks.find((block) => block.service === service)}
            canRemove={lock?.isLoose(now) ?? false}
          />
        ))}
      </div>
    </div>
  );
}
