import { KeyRound } from '@dopaminita/design-system-web/icons';
import { LOCK_LIMITS } from '@dopaminita/shared/constants/lock';
import { useTranslation } from 'react-i18next';
import { useLockWords } from '../hooks/use-lock-words';
import type { RequestView } from '../lib/lock-views';
import { ThingTiles } from './thing-tiles';

/** What was asked for, and for how long. */
export function RequestSummary({
  request,
}: {
  request: Pick<RequestView, 'kind' | 'blocks' | 'minutes'>;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const isChange = request.kind === 'change';

  return (
    <div className="flex min-w-0 items-center gap-3">
      {isChange ? (
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[27%] bg-accent-gold text-black">
          <KeyRound className="size-5" aria-hidden="true" />
        </span>
      ) : (
        <ThingTiles things={request.blocks} className="size-11" />
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-md font-semibold text-ink-900">
          {isChange ? t('lock.ask.rules') : words.all(request.blocks.map(({ name }) => name))}
        </span>
        <span className="text-sm text-ink-600">
          {words.span(isChange ? LOCK_LIMITS.CHANGE_MINUTES : request.minutes)}
        </span>
      </div>
    </div>
  );
}
