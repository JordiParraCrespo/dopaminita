import { Bubble } from '@dopaminita/design-system-web';
import type { GuardianshipEntity, RequestEntity } from '@dopaminita/frontend-consumer';
import {
  formatRelativeTime,
  RequestSummary,
  useLocale,
  useLockWords,
} from '@dopaminita/frontend-web';
import { LOCK_LIMITS } from '@dopaminita/shared/constants/lock';
import { useTranslation } from 'react-i18next';

/** What the owner wants and why, with everything needed to judge it. */
export function Asked({
  request,
  page: { ownerName: owner, blocks },
  now,
}: {
  request: RequestEntity;
  page: GuardianshipEntity;
  now: Date;
}) {
  const { t } = useTranslation();
  const words = useLockWords();
  const when = formatRelativeTime(request.createdAt, useLocale(), now);
  const isChange = request.kind === 'change';
  // The owner named these, so the guardian is told what the name stands for.
  const custom = blocks.filter(
    ({ id, service }) => service === 'custom' && request.blocks.some((it) => it.id === id),
  );
  const sites = custom.flatMap(({ domains }) => domains);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink-900">
          {t(isChange ? 'guardianship.request.wantsChange' : 'guardianship.request.wants', {
            owner,
          })}
        </h2>
        <span className="shrink-0 text-sm text-ink-600">
          {when ?? t('guardianship.request.now')}
        </span>
      </div>
      {isChange ? (
        <p className="text-base leading-normal text-ink-600">
          {t('guardianship.request.changeNote', {
            owner,
            time: words.span(LOCK_LIMITS.CHANGE_MINUTES),
          })}
        </p>
      ) : (
        <RequestSummary request={request} />
      )}
      {sites.length > 0 ? (
        <p className="text-sm leading-normal text-ink-600">
          {t('guardianship.request.covers', { sites: words.all(sites) })}
        </p>
      ) : null}
      {request.reason ? (
        <Bubble side="quote">{request.reason}</Bubble>
      ) : (
        <p className="text-sm text-ink-600">{t('guardianship.request.noReason', { owner })}</p>
      )}
    </div>
  );
}
