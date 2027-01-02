import type { ActivityEntity } from '@dopaminita/frontend-consumer';
import { type LockWords, replyText } from '@dopaminita/frontend-web';
import { type GuardianCharacter, LOCK_LIMITS } from '@dopaminita/shared/constants/lock';
import type { TFunction } from 'i18next';

export interface StoryLine {
  id: string;
  at: Date;
  from: 'me' | 'mascot' | 'guardian';
  text: string;
  /** Who it is, when a guardian says it. */
  guardian?: { name: string; character: GuardianCharacter };
}

/**
 * What happened, told as the chat it was: what the owner asked is theirs, what a
 * guardian answered is the guardian's, and Dopaminita tells the rest. Some
 * things take two lines.
 */
export function tellActivity(
  { id, type, data, createdAt: at }: ActivityEntity,
  t: TFunction,
  words: LockWords,
): StoryLine[] {
  const things = words.all(data.blocks ?? []);
  const many = (data.blocks?.length ?? 0) > 1;
  const isChange = data.kind === 'change';
  const time = words.span(isChange ? LOCK_LIMITS.CHANGE_MINUTES : (data.minutes ?? 0));
  const guardian = data.guardian ?? t('lock.story.someone');
  const device = data.device ?? '';

  const me = (text: string, part = ''): StoryLine => ({ id: id + part, at, from: 'me', text });
  const mascot = (text: string, part = ''): StoryLine => ({
    id: id + part,
    at,
    from: 'mascot',
    text,
  });
  const said = (text: string): StoryLine =>
    data.character
      ? {
          id,
          at,
          from: 'guardian',
          text,
          guardian: { name: guardian, character: data.character },
        }
      : mascot(`${guardian}: ${text}`);

  switch (type) {
    case 'request.created': {
      const ask = me(
        isChange
          ? t('lock.story.request.createdChange')
          : t('lock.story.request.created', { things, time }),
      );
      return data.reason ? [ask, me(data.reason, '-why')] : [ask];
    }
    case 'request.nudged':
      return [me(t('lock.story.request.nudged'))];
    case 'request.cancelled':
      return [me(t('lock.story.request.cancelled'))];
    case 'request.approved':
      return [said(t('lock.story.request.approved'))];
    case 'request.declined':
      return [said(replyText(data.message ?? '', t))];
    case 'request.opened':
      if (isChange) return [mascot(t('lock.story.request.openedChange', { guardian, time }))];
      return [
        mascot(
          t(many ? 'lock.story.request.openedMany' : 'lock.story.request.opened', {
            guardian,
            things,
            time,
          }),
        ),
      ];
    case 'request.opened-alone':
      return [
        mascot(
          isChange
            ? t('lock.story.request.openedAloneChange', { time })
            : t('lock.story.request.openedAlone', { things, time }),
        ),
      ];
    case 'request.closed':
      return [
        me(isChange ? t('lock.open.rulesDone') : t('lock.story.request.closed', { things })),
        mascot(t('lock.story.request.closedReply'), '-reply'),
      ];
    case 'lock.on':
      return [mascot(t('lock.story.lock.on'))];
    case 'lock.off':
      return [mascot(t('lock.story.lock.off'))];
    case 'block.added':
      return [mascot(t('lock.story.block.added', { things }))];
    case 'block.changed':
      return [mascot(t('lock.story.block.changed', { things }))];
    case 'block.removed':
      return [mascot(t('lock.story.block.removed', { things }))];
    case 'guardian.joined':
      return [said(t('lock.story.guardian.joined'))];
    case 'guardian.invited':
      return [mascot(t('lock.story.guardian.invited', { guardian }))];
    case 'guardian.left':
      return [mascot(t('lock.story.guardian.left', { guardian }))];
    case 'guardian.removed':
      return [mascot(t('lock.story.guardian.removed', { guardian }))];
    case 'device.added':
      return [mascot(t('lock.story.device.added', { device }))];
    case 'device.on':
      return [mascot(t('lock.story.device.on', { device }))];
    case 'device.off':
      return [mascot(t('lock.story.device.off', { device }))];
    case 'device.quiet':
      return [mascot(t('lock.story.device.quiet', { device }))];
    case 'device.gone':
      return [mascot(t('lock.story.device.gone', { device }))];
  }
}
