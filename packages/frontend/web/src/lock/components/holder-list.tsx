import { buttonVariants, cn } from '@dopaminita/design-system-web';
import { KeyRound } from '@dopaminita/design-system-web/icons';
import { useTranslation } from 'react-i18next';
import { PlushFace } from '../../mascot';
import { whatsappLink } from '../../platform';
import { BrandIcon } from '../../services';
import type { AnswerView, HolderView } from '../lib/lock-views';
import { replyText } from '../lib/reply-text';

/**
 * Everyone who was asked and what each said. One who has not answered can be
 * written to: a friend looks at a chat before they look at a notification.
 */
export function HolderList({
  holders,
  answers,
  now,
  messageFor,
}: {
  holders: readonly HolderView[];
  answers: readonly AnswerView[];
  now: Date;
  /** What to write to one of them, with the link to their page in it. */
  messageFor: (holder: HolderView) => string;
}) {
  const { t } = useTranslation();

  return (
    <ul className="flex flex-col gap-3">
      {holders.map((holder) => {
        const answer = answers.find(({ guardianId }) => guardianId === holder.id);
        const hasPin = answer?.pinUntil ? answer.pinUntil > now : false;

        return (
          <li key={holder.id} className="flex items-center gap-3">
            <PlushFace character={holder.character} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-base font-medium text-ink-900">{holder.name}</span>
              <span
                className={cn(
                  'flex items-center gap-1.5 text-sm leading-snug',
                  hasPin ? 'text-status-active' : 'text-ink-600',
                )}
              >
                {hasPin ? <KeyRound className="size-3.5 shrink-0" aria-hidden="true" /> : null}
                {hasPin
                  ? t('lock.request.saidYes')
                  : answer?.answer === 'no'
                    ? replyText(answer.message, t)
                    : t(holder.reach ? 'lock.request.asked' : 'lock.request.unreachable')}
              </span>
            </div>
            {answer?.answer === 'no' ? null : (
              <a
                href={whatsappLink(messageFor(holder))}
                target="_blank"
                rel="noreferrer"
                aria-label={`${t('lock.request.whatsapp')}: ${holder.name}`}
                className={buttonVariants({ variant: 'secondary', size: 'icon' })}
              >
                <BrandIcon brand="whatsapp" className="size-4.5" />
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
