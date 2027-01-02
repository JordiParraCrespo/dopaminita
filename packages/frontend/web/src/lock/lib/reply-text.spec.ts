import { DECLINE_REPLIES } from '@dopaminita/shared/constants/lock';
import type { TFunction } from 'i18next';
import { expect, it } from 'vitest';
import { replyText } from './reply-text';

const t = ((key: string) => key) as unknown as TFunction;

it.each(DECLINE_REPLIES)('says the ready answer "%s" in the language of who reads it', (reply) => {
  expect(replyText(reply, t)).toBe(`lock.replies.${reply}`);
});

it('repeats what a guardian wrote, and says something when they wrote nothing', () => {
  expect(replyText('Finish your homework', t)).toBe('Finish your homework');
  expect(replyText('', t)).toBe('lock.story.request.declined');
  // Not one of ours, however much it looks like a key.
  expect(replyText('toString', t)).toBe('toString');
});
