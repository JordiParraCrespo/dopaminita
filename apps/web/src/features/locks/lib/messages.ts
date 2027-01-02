import type { RequestEntity } from '@dopaminita/frontend-consumer';
import type { LockWords } from '@dopaminita/frontend-web';
import type { TFunction } from 'i18next';

/** The page of a guardian, on the same site as this one. */
export const guardianPageUrl = (guardianId: string) =>
  new URL(`/g/${guardianId}`, window.location.origin).href;

/** What to write to a guardian about a request, with the link to answer it. */
export function requestMessage(
  request: RequestEntity,
  guardianId: string,
  t: TFunction,
  words: LockWords,
): string {
  const url = guardianPageUrl(guardianId);
  if (request.kind === 'change') return t('lock.request.whatsappTextChange', { url });
  return t('lock.request.whatsappText', {
    things: words.all(request.blocks.map(({ name }) => name)),
    time: words.span(request.minutes),
    url,
  });
}
