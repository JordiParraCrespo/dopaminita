import { Button } from '@dopaminita/design-system-web';
import { useLock, useLockActivity } from '@dopaminita/frontend-consumer/react';
import {
  ChatTime,
  chatTime,
  LoadFailed,
  startsNewMoment,
  useLocale,
  useLockWords,
} from '@dopaminita/frontend-web';
import { useNow } from '@dopaminita/react-hooks';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { StoryBubble } from '@/features/locks/components/story-bubble';
import { tellActivity } from '@/features/locks/lib/story';

/**
 * Everything that happened, as the chat it was. Before the keys are handed over
 * for the first time there is nothing to tell: setting it up is the whole chat.
 */
export function Story() {
  const { t } = useTranslation();
  const words = useLockWords();
  const locale = useLocale();
  const today = new Date(useNow(60_000));
  const { data: lock } = useLock();
  const story = useLockActivity();

  if (story.isError && !story.data) {
    return (
      <LoadFailed
        error={story.error}
        fallback={t('lock.chat.failed')}
        isRetrying={story.isFetching}
        onRetry={story.refetch}
      />
    );
  }
  if (!lock || !story.data) return null;
  if (!lock.isOn && !story.data.some(({ type }) => type.startsWith('lock.'))) return null;

  const lines = story.data.flatMap((activity) => tellActivity(activity, t, words));

  return (
    <>
      {story.hasNextPage ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={story.isFetchingNextPage}
          onClick={() => story.fetchNextPage()}
          className="self-center"
        >
          {t('lock.chat.loadEarlier')}
        </Button>
      ) : null}
      <div role="log" aria-label={t('lock.chat.title')} className="flex flex-col gap-1.5">
        {lines.map((line, index) => (
          <Fragment key={line.id}>
            {startsNewMoment(line.at, lines[index - 1]?.at) ? (
              <ChatTime>{chatTime(line.at, today, locale)}</ChatTime>
            ) : null}
            <StoryBubble line={line} />
          </Fragment>
        ))}
      </div>
    </>
  );
}
