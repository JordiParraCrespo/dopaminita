import { I18nService } from '@dopaminita/backend-i18n';
import en from '@dopaminita/translations/en/index.json';
import es from '@dopaminita/translations/es/index.json';
import { describe, expect, it } from 'vitest';
import { DeviceMovedDomainEvent } from '../../devices/domain/events/device-moved.domain-event';
import { GuardianChangedDomainEvent } from '../../guardians/domain/events/guardian-changed.domain-event';
import { BlockChangedDomainEvent } from '../../locks/domain/events/block-changed.domain-event';
import { LockTurnedDomainEvent } from '../../locks/domain/events/lock-turned.domain-event';
import {
  type RequestMove,
  RequestMovedDomainEvent,
} from '../../requests/domain/events/request-moved.domain-event';
import {
  blockStory,
  deviceStory,
  duration,
  guardianStory,
  lockStory,
  requestStory,
  type Story,
  tell,
} from '../application/story.factory';

const missing: string[] = [];
const i18n = new I18nService({
  bundles: { en, es },
  defaultLocale: 'en',
  onMissingKey: (_, key) => missing.push(key),
});

const common = { aggregateId: 'id', ownerId: 'owner' };
const request = (move: RequestMove, more: Partial<RequestMovedDomainEvent> = {}) =>
  new RequestMovedDomainEvent({
    ...common,
    move,
    kind: 'open',
    blocks: ['X'],
    minutes: 30,
    asked: '',
    guardianId: 'mum',
    guardianName: 'Mum',
    guardianCharacter: 'bruna',
    message: '',
    answeredBy: ['mum'],
    ...more,
  });

const stories: [string, Story | null][] = [
  ...(['created', 'nudged', 'opened', 'opened-alone'] as const).flatMap(
    (move): [string, Story | null][] => [
      [`${move}`, requestStory(request(move))],
      [`${move}, with a reason`, requestStory(request(move, { asked: 'News' }))],
      [`${move}, to change the rules`, requestStory(request(move, { kind: 'change', blocks: [] }))],
      [
        `${move}, to change the rules with a reason`,
        requestStory(request(move, { kind: 'change', blocks: [], asked: 'News' })),
      ],
    ],
  ),
  ['lock on', lockStory(new LockTurnedDomainEvent({ ...common, on: true }))],
  ['lock off', lockStory(new LockTurnedDomainEvent({ ...common, on: false }))],
  [
    'block removed',
    blockStory(new BlockChangedDomainEvent({ ...common, change: 'removed', name: 'X' })),
  ],
  ...(['joined', 'left', 'removed'] as const).map((change): [string, Story | null] => [
    `guardian ${change}`,
    guardianStory(
      new GuardianChangedDomainEvent({ ...common, change, name: 'Mum', character: 'bruna' }),
    ),
  ]),
  ...(['on', 'off', 'quiet', 'gone'] as const).map((move): [string, Story | null] => [
    `device ${move}`,
    deviceStory(new DeviceMovedDomainEvent({ ...common, move, kind: 'iphone', name: 'iPhone' })),
  ]),
];

describe('what guardians are told', () => {
  it.each(stories)('has words in every language for: %s', (_, story) => {
    if (!story) throw new Error('Nothing to tell');
    for (const locale of ['en', 'es']) {
      const { title, body } = tell(story, 'Jordi', i18n.for(locale));
      for (const text of [title, body]) {
        expect(text).not.toBe('');
        expect(text).not.toMatch(/\{\{|guardian\.notes|undefined/);
      }
    }
    expect(missing).toEqual([]);
  });

  it('keeps to itself what needs nothing from a guardian', () => {
    for (const move of ['approved', 'declined', 'cancelled', 'closed'] as const) {
      expect(requestStory(request(move))).toBeNull();
    }
    const block = (change: 'added' | 'changed') =>
      blockStory(new BlockChangedDomainEvent({ ...common, change, name: 'X' }));
    expect([block('added'), block('changed')]).toEqual([null, null]);
    const added = { ...common, move: 'added', kind: 'chrome', name: 'Chrome' } as const;
    expect(deviceStory(new DeviceMovedDomainEvent(added))).toBeNull();
  });

  it('spares the guardian whose PIN opened it, and reminds only who has not answered', () => {
    expect(requestStory(request('opened'))?.skip).toEqual(['mum']);
    expect(requestStory(request('nudged', { answeredBy: ['mum', 'nil'] }))?.skip).toEqual([
      'mum',
      'nil',
    ]);
    expect(requestStory(request('created'))?.skip).toBeUndefined();
  });

  it('lists several things and says hours as people do', () => {
    const story = requestStory(
      request('created', { blocks: ['X', 'Instagram', 'TikTok'], minutes: 60 }),
    ) as Story;
    expect(tell(story, 'Jordi', i18n.for('en'))).toEqual({
      title: 'Jordi wants to open X, Instagram, and TikTok',
      body: 'For 1 hour. Will you give a PIN?',
    });
    expect(tell(story, 'Jordi', i18n.for('es'))).toEqual({
      title: 'Jordi quiere abrir X, Instagram y TikTok',
      body: 'Durante 1 hora. ¿Le das un PIN?',
    });
    expect([15, 30, 60, 120].map((minutes) => duration(minutes, 'en'))).toEqual([
      '15 minutes',
      '30 minutes',
      '1 hour',
      '2 hours',
    ]);
  });
});
