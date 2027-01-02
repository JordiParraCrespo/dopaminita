import type { TFunction } from 'i18next';
import type { RequestView } from './lock-views';
import type { LockWords } from './lock-words';

/** What to write to a guardian about a request, with the link to answer it. */
export function requestMessage(
  request: Pick<RequestView, 'kind' | 'blocks' | 'minutes'>,
  url: string,
  t: TFunction,
  words: LockWords,
): string {
  if (request.kind === 'change') return t('lock.request.whatsappTextChange', { url });
  return t('lock.request.whatsappText', {
    things: words.all(request.blocks.map(({ name }) => name)),
    time: words.span(request.minutes),
    url,
  });
}
