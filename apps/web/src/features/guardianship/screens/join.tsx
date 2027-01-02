import { Alert, AlertDescription, Button } from '@dopaminita/design-system-web';
import { Ban, KeyRound, type LucideIcon, MessageCircle } from '@dopaminita/design-system-web/icons';
import { useAcceptInvite, useInvitePreview } from '@dopaminita/frontend-consumer/react';
import type { AppError } from '@dopaminita/frontend-core';
import {
  GuardianPlush,
  LanguageSwitcher,
  LoadFailed,
  NoticePage,
  RowMedia,
  useErrorMessage,
  useLocale,
  useLockWords,
} from '@dopaminita/frontend-web';
import { LOCALES } from '@dopaminita/shared/schemas/profile';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { InsideAppNote } from '@/features/guardianship/components/inside-app-note';
import { isInsideAnApp } from '@/features/guardianship/lib/push';

const HOW = [
  { icon: MessageCircle, text: 'guardianship.join.how.ask' },
  { icon: KeyRound, text: 'guardianship.join.how.decide' },
  { icon: Ban, text: 'guardianship.join.how.nothing' },
] as const satisfies readonly { icon: LucideIcon; text: string }[];

/** What a friend sees when they open the link: who asks, what it means, and one button. */
export function JoinScreen({
  token,
  onJoined,
}: {
  /** Comes after the `#` of the link, so it never reaches a server's log. */
  token: string;
  onJoined: (guardianId: string) => void;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const resolveError = useErrorMessage();
  const ownLocale = useLocale();
  const invite = useInvitePreview(token || null);
  const accept = useAcceptInvite();
  const [isInside] = useState(() => isInsideAnApp());

  const failure = (accept.error ?? invite.error) as AppError | null;
  // A chat can cut a long link short, and what is left of it is no token.
  if (!token || failure?.status === 400) {
    return (
      <NoticePage
        mood="no"
        title={t('guardianship.join.missingTitle')}
        description={t('guardianship.join.missingBody')}
      />
    );
  }
  if (failure?.code === 'GUARDIAN_005') {
    return (
      <NoticePage
        mood="no"
        title={t('guardianship.join.ownTitle')}
        description={t('guardianship.join.ownBody')}
      />
    );
  }
  if (failure?.code === 'GUARDIAN_003' || failure?.code === 'GUARDIAN_004') {
    return (
      <NoticePage
        mood="no"
        title={t('guardianship.join.goneTitle')}
        description={resolveError(failure).message}
      />
    );
  }
  if (!invite.data) {
    return (
      <NoticePage mood="wait" title={t('guardianship.join.loading')}>
        {invite.error ? (
          <LoadFailed
            error={invite.error}
            isRetrying={invite.isFetching}
            onRetry={invite.refetch}
          />
        ) : null}
      </NoticePage>
    );
  }

  const { ownerName: owner, name, character, expiresAt } = invite.data;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center gap-7 px-6 py-14">
      <LanguageSwitcher className="fixed top-4 right-4 z-10" />
      <div className="flex flex-col items-center text-center">
        <GuardianPlush character={character} className="size-52" />
        <p className="mt-1 text-sm text-ink-600">{t('guardianship.join.youAre', { name })}</p>
        <h1 className="mt-4 text-3xl font-semibold text-balance text-ink-900">
          {t('guardianship.join.title', { owner })}
        </h1>
        <p className="mt-2.5 text-base leading-normal text-balance text-ink-600">
          {t('guardianship.join.intro', { owner })}
        </p>
      </div>

      <ul className="flex w-full flex-col gap-3.5">
        {HOW.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-3.5 text-base leading-snug text-ink-900">
            <RowMedia>
              <Icon aria-hidden="true" />
            </RowMedia>
            {t(text, { owner })}
          </li>
        ))}
      </ul>

      <div className="flex w-full flex-col items-center gap-3.5">
        {isInside ? <InsideAppNote /> : null}
        {accept.error ? (
          <Alert variant="destructive">
            <AlertDescription>
              {resolveError(accept.error, t('common.error')).message}
            </AlertDescription>
          </Alert>
        ) : null}
        <Button
          type="button"
          variant="blue"
          size="lg"
          className="w-full"
          // Until the next page is here: a second press would find the link used.
          disabled={accept.isPending || accept.isSuccess}
          onClick={() =>
            accept.mutate(
              { token, locale: LOCALES.find((it) => it === ownLocale) ?? LOCALES[0] },
              { onSuccess: onJoined },
            )
          }
        >
          {t('guardianship.join.accept')}
        </Button>
        <p className="text-sm text-ink-400">
          {t('guardianship.join.expires', { date: words.day(expiresAt) })}
        </p>
      </div>
    </main>
  );
}
