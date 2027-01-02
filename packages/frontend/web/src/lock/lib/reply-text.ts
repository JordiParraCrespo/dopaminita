import { DECLINE_REPLIES, type DeclineReply } from '@dopaminita/shared/constants/lock';
import type { TFunction } from 'i18next';

const isReply = (message: string): message is DeclineReply =>
  (DECLINE_REPLIES as readonly string[]).includes(message);

/**
 * A guardian's "no" as the owner reads it: one of the ready answers comes as
 * its key, so each side has it in their own language.
 */
export function replyText(message: string, t: TFunction): string {
  if (!message) return t('lock.story.request.declined');
  return isReply(message) ? t(`lock.replies.${message}`) : message;
}
