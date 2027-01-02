import { Alert, AlertDescription } from '@dopaminita/design-system-web';
import { useLock } from '@dopaminita/frontend-consumer/react';
import { useErrorMessage, useLockNow } from '@dopaminita/frontend-web';
import { SERVICE_KEYS } from '@dopaminita/shared/constants/lock';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppTile } from '@/features/locks/sections/app-tile';

/** The apps people usually want out of reach. */
export function AppPicker() {
  const { data: lock } = useLock();
  const now = useLockNow(lock);
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const [failure, setFailure] = useState<Error | null>(null);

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
            onFailure={setFailure}
          />
        ))}
      </div>
      {failure ? (
        <Alert variant="destructive" className="mt-3">
          <AlertDescription>{resolveError(failure, t('common.error')).message}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
}
