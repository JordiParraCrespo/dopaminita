import type { BlockEntity } from '@dopaminita/frontend-consumer';
import { useAskGuardians } from '@dopaminita/frontend-consumer/react';
import { AskForm, useErrorMessage } from '@dopaminita/frontend-web';
import { useTranslation } from 'react-i18next';
import { lockChanged } from '@/features/locks/lib/worker';

/** Asks the guardians to open some of these for a while. */
export function Ask({
  things,
  areChosen = false,
}: {
  things: readonly BlockEntity[];
  /** On the page of one site, what keeps it asleep is what is asked for. */
  areChosen?: boolean;
}) {
  const { t } = useTranslation();
  const resolveError = useErrorMessage();
  const ask = useAskGuardians({ onSuccess: lockChanged });

  return (
    <AskForm
      things={things}
      initialThingIds={areChosen ? things.map(({ id }) => id) : undefined}
      isPending={ask.isPending}
      problem={ask.error && resolveError(ask.error, t('common.error')).message}
      onAsk={(values) => ask.mutate({ ...values, source: 'chrome' })}
    />
  );
}
