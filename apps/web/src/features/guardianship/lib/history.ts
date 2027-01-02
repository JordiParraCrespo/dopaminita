import type { ActivityEntity } from '@dopaminita/frontend-consumer';
import type { LockWords } from '@dopaminita/frontend-web';
import type { TFunction } from 'i18next';

/** One thing that happened, in a sentence about the owner: this page is not theirs. */
export function tellHistory(
  { type, data }: ActivityEntity,
  owner: string,
  t: TFunction,
  words: LockWords,
): string {
  const things = words.all(data.blocks ?? []);
  const time = words.span(data.minutes ?? 0);
  const guardian = data.guardian ?? '';
  const device = data.device ?? '';
  const isChange = data.kind === 'change';

  switch (type) {
    case 'request.created':
      return isChange
        ? t('guardianship.story.request.createdChange', { owner })
        : t('guardianship.story.request.created', { owner, things, time });
    case 'request.nudged':
      return t('guardianship.story.request.nudged', { owner });
    case 'request.approved':
      return t('guardianship.story.request.approved', { guardian });
    case 'request.declined':
      return t('guardianship.story.request.declined', { guardian });
    case 'request.opened':
      return isChange
        ? t('guardianship.story.request.openedChange', { guardian })
        : t('guardianship.story.request.opened', { guardian, things, time });
    case 'request.opened-alone':
      return isChange
        ? t('guardianship.story.request.openedAloneChange')
        : t('guardianship.story.request.openedAlone', { things });
    case 'request.closed':
      return isChange
        ? t('guardianship.story.request.closedChange', { owner })
        : t('guardianship.story.request.closed', { owner, things });
    case 'request.cancelled':
      return t('guardianship.story.request.cancelled', { owner });
    case 'lock.on':
      return t('guardianship.story.lock.on', { owner });
    case 'lock.off':
      return t('guardianship.story.lock.off', { owner });
    case 'block.added':
      return t('guardianship.story.block.added', { owner, things });
    case 'block.changed':
      return t('guardianship.story.block.changed', { owner, things });
    case 'block.removed':
      return t('guardianship.story.block.removed', { owner, things });
    case 'guardian.invited':
      return t('guardianship.story.guardian.invited', { owner, guardian });
    case 'guardian.joined':
      return t('guardianship.story.guardian.joined', { guardian });
    case 'guardian.left':
      return t('guardianship.story.guardian.left', { guardian });
    case 'guardian.removed':
      return t('guardianship.story.guardian.removed', { owner, guardian });
    case 'device.added':
      return t('guardianship.story.device.added', { owner, device });
    case 'device.on':
      return t('guardianship.story.device.on', { device });
    case 'device.off':
      return t('guardianship.story.device.off', { device });
    case 'device.quiet':
      return t('guardianship.story.device.quiet', { device });
    case 'device.gone':
      return t('guardianship.story.device.gone', { owner, device });
  }
}
