import type { LocalizedFormatter } from '@dopaminita/backend-i18n';
import type { DeviceMovedDomainEvent } from '../../devices/domain/events/device-moved.domain-event';
import type { GuardianChangedDomainEvent } from '../../guardians/domain/events/guardian-changed.domain-event';
import type { BlockChangedDomainEvent } from '../../locks/domain/events/block-changed.domain-event';
import type { LockTurnedDomainEvent } from '../../locks/domain/events/lock-turned.domain-event';
import type { RequestMovedDomainEvent } from '../../requests/domain/events/request-moved.domain-event';

/** Something the guardians are told, before anyone's language is known. */
export interface Story {
  tag: string;
  /** Where its words are, under `guardian.notes`. */
  key: string;
  words: { blocks?: readonly string[]; minutes?: number } & Record<string, unknown>;
  /** Guardians who know already, or have nothing to do about it. */
  skip?: readonly string[];
  /** Only worth telling while the guardians hold the keys. */
  whenLocked?: boolean;
}

export function requestStory(event: RequestMovedDomainEvent): Story | null {
  const { aggregateId, move, kind, blocks, minutes, asked } = event;
  const tag = `request-${aggregateId}`;
  const words = { blocks, minutes, reason: asked, guardian: event.guardianName ?? '' };
  const about = kind === 'change' ? 'Change' : '';
  switch (move) {
    case 'created':
      return { tag, key: `asked${about}${asked ? '' : 'Bare'}`, words };
    case 'nudged':
      return { tag, key: `nudged${about}`, words, skip: event.answeredBy };
    case 'opened':
      return {
        tag,
        key: `opened${about}`,
        words,
        skip: event.guardianId ? [event.guardianId] : [],
      };
    case 'opened-alone':
      return { tag, key: `openedAlone${about}`, words };
    default:
      return null;
  }
}

export function lockStory({ on }: LockTurnedDomainEvent): Story {
  return { tag: 'lock', key: on ? 'lockOn' : 'lockOff', words: {} };
}

/** The last thing a guardian hears: the account they helped is gone, and their key with it. */
export function farewellStory(ownerId: string): Story {
  return { tag: `farewell-${ownerId}`, key: 'farewell', words: {} };
}

export function blockStory({ aggregateId, change, name }: BlockChangedDomainEvent): Story | null {
  if (change !== 'removed') return null;
  const words = { blocks: [name] };
  return { tag: `block-${aggregateId}`, key: 'blockRemoved', words, whenLocked: true };
}

export function guardianStory(event: GuardianChangedDomainEvent): Story | null {
  const { aggregateId, change, name } = event;
  if (change === 'invited') return null;
  const key = { joined: 'guardianJoined', left: 'guardianLeft', removed: 'guardianRemoved' }[
    change
  ];
  const tag = `guardian-${aggregateId}`;
  return { tag, key, words: { guardian: name }, skip: [aggregateId], whenLocked: true };
}

export function deviceStory({ aggregateId, move, name }: DeviceMovedDomainEvent): Story | null {
  if (move === 'added') return null;
  const key = { on: 'deviceOn', off: 'deviceOff', quiet: 'deviceQuiet', gone: 'deviceGone' }[move];
  return { tag: `device-${aggregateId}`, key, words: { device: name }, whenLocked: true };
}

export function tell(
  story: Story,
  owner: string,
  t: LocalizedFormatter,
): { title: string; body: string } {
  const { blocks = [], minutes = 0, ...words } = story.words;
  const vars = {
    ...(words as Record<string, string>),
    owner,
    things: new Intl.ListFormat(t.locale).format(blocks),
    time: duration(minutes, t.locale),
  };
  return {
    title: t.t(`guardian.notes.${story.key}.title`, vars),
    body: t.t(`guardian.notes.${story.key}.body`, vars),
  };
}

/** `30 minutes`, `1 hour`. */
export function duration(minutes: number, locale: string): string {
  const [value, unit] =
    minutes % 60 === 0 && minutes ? [minutes / 60, 'hour'] : [minutes, 'minute'];
  return new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'long' }).format(value);
}
