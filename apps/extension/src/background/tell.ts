import type { LockEntity } from '@dopaminita/frontend-consumer/lock';
import { toldItem } from '@/runtime/items';

export interface News {
  /** One answer, so that it is told once. */
  readonly key: string;
  readonly name: string;
  readonly answer: 'yes' | 'no';
  readonly message: string;
}

/** The answers to the request that waits, without the ones that were told and the PINs that ran out. */
export function newsOf(lock: LockEntity, now: Date, told: readonly string[]): News[] {
  const { request } = lock;
  if (!request?.isWaiting) return [];
  return request.answers
    .filter((answer) => answer.answer === 'no' || answer.hasPin(now))
    .map(({ guardianId, answer, message, answeredAt }) => ({
      key: `${request.id}/${guardianId}/${Number(answeredAt)}`,
      name: lock.guardians.find(({ id }) => id === guardianId)?.name ?? '',
      answer,
      message,
    }))
    .filter(({ key }) => !told.includes(key));
}

/** What a guardian said: one of the ready answers, or their own words. */
const words = (message: string) => chrome.i18n.getMessage(`reply_${message}`) || message;

/** Tells what the guardians answered, to somebody who went on to something else. */
export async function tell(lock: LockEntity, now: Date): Promise<void> {
  const told = await toldItem.get();
  const news = newsOf(lock, now, told);
  if (news.length === 0) return;
  // Said before it is shown: twice is worse than never, and the page shows it anyway.
  const isCurrent = (key: string) => key.startsWith(`${lock.request?.id}/`);
  await toldItem.set([...told.filter(isCurrent), ...news.map(({ key }) => key)]);

  for (const { key, name, answer, message } of news) {
    await chrome.notifications.create(key, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon-128.png'),
      title: chrome.i18n.getMessage(answer === 'yes' ? 'saidYes' : 'saidNo', [name]),
      message: answer === 'yes' ? chrome.i18n.getMessage('saidYesBody', [name]) : words(message),
    });
  }
}
