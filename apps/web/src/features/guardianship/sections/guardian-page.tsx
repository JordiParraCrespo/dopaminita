import { useGuardianship } from '@dopaminita/frontend-consumer/react';
import type { AppError } from '@dopaminita/frontend-core';
import { GuardianPlush, LoadFailed, Mascot } from '@dopaminita/frontend-web';
import { useNow } from '@dopaminita/react-hooks';
import { useTranslation } from 'react-i18next';
import { LockOverview } from '@/features/guardianship/components/lock-overview';
import { useGuardianLanguage } from '@/features/guardianship/hooks/use-guardian-language';
import { usePageManifest } from '@/features/guardianship/hooks/use-page-manifest';
import { AlertsCard } from '@/features/guardianship/sections/alerts-card';
import { KeySettings } from '@/features/guardianship/sections/key-settings';
import { RequestCard } from '@/features/guardianship/sections/request-card';
import { UnknownBrowser } from '@/features/guardianship/sections/unknown-browser';

/** The page of one guardian: who they are, what is asked of them, and what they guard. */
export function GuardianPage({
  guardianId,
  handOff,
  onResigned,
}: {
  guardianId: string;
  handOff: string | undefined;
  onResigned: () => void;
}) {
  const { t } = useTranslation();
  const { data: page, error, isFetching, refetch } = useGuardianship(guardianId, handOff);
  const now = new Date(useNow(1000) + (page?.clockLag ?? 0));
  useGuardianLanguage(page?.guardian.locale);
  usePageManifest(page?.manifest, page?.guardian.character);

  if ((error as AppError | null)?.code === 'GUARDIAN_006') {
    return <UnknownBrowser guardianId={guardianId} />;
  }
  if (!page) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-5 px-6">
        <Mascot mood="wait" className="size-40" />
        {error ? (
          <LoadFailed
            error={error}
            fallback={t('guardianship.page.failed')}
            isRetrying={isFetching}
            onRetry={refetch}
          />
        ) : (
          <p role="status" className="text-base text-ink-600">
            {t('common.loading')}
          </p>
        )}
      </main>
    );
  }

  const { guardian, ownerName: owner, isOn, waiting, ownAnswer } = page;
  // Hears about it already, so how to is no longer the first thing to read.
  const isReachable = guardian.hasPush || guardian.email !== null;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-7 px-5 pt-8 pb-20">
      <header className="flex flex-col items-center text-center">
        <GuardianPlush
          character={guardian.character}
          mood={waiting && ownAnswer !== 'no' ? 'give' : 'idle'}
          className="size-44"
        />
        <h1 className="mt-3 text-2xl font-semibold text-balance text-ink-900">
          {t(isOn ? 'guardianship.page.holds' : 'guardianship.page.holdsSetup', { owner })}
        </h1>
        {waiting ? null : (
          <p className="mt-2 text-base leading-normal text-balance text-ink-600">
            {t(isOn ? 'guardianship.page.quiet' : 'guardianship.page.quietSetup', { owner })}
          </p>
        )}
      </header>

      <RequestCard page={page} now={now} />
      {isReachable ? null : <AlertsCard page={page} />}
      <LockOverview page={page} now={now} />
      {isReachable ? <AlertsCard page={page} /> : null}
      <KeySettings page={page} onResigned={onResigned} />
    </main>
  );
}
