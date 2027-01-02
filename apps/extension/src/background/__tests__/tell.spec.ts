import { toLock } from '@dopaminita/frontend-consumer/lock';
import { beforeEach, expect, it, vi } from 'vitest';
import { createFakeChrome, type FakeChrome } from '@/runtime/__tests__/fake-chrome';
import {
  answer,
  guardianDto,
  iso,
  lockDto,
  NOW,
  requestDto,
} from '@/runtime/__tests__/lock.fixtures';
import { toldItem } from '@/runtime/items';
import { tell } from '../tell';

/**
 * What the guardians answered, told to somebody who went on to something
 * else. What breaks if these fail: Mum waits with a PIN nobody asks her for,
 * or the same notification comes back every half a minute.
 */
let fake: FakeChrome;
beforeEach(() => {
  fake = createFakeChrome();
  vi.stubGlobal('chrome', fake.chrome);
  return () => vi.unstubAllGlobals();
});

const lock = (...answers: ReturnType<typeof answer>[]) =>
  toLock(
    lockDto({
      guardians: [guardianDto(), guardianDto({ id: 'nil', name: 'Nil' })],
      request: requestDto({ answers }),
    }),
    NOW.getTime(),
  );
const shown = () => Object.values(fake.browser.notifications);

it('says nothing while nobody answers', async () => {
  await tell(lock(), NOW);
  await tell(toLock(lockDto(), NOW.getTime()), NOW);
  expect(shown()).toEqual([]);
});

it('names who has a PIN, and says what to do with it', async () => {
  await tell(lock(answer('yes')), NOW);
  expect(shown()).toEqual([
    { title: 'Mum said yes', message: 'Ask Mum for the PIN and type it in.' },
  ]);
});

it.each([
  ['one of the ready answers', 'later', 'Not now. Ask me again later.'],
  ['words of their own', 'Dinner is ready $1', 'Dinner is ready $1'],
  ['nothing', '', ''],
])('passes on a no with %s', async (_, message, body) => {
  await tell(lock(answer('no', { message })), NOW);
  expect(shown()).toEqual([{ title: 'Mum said no', message: body }]);
});

it('tells each answer once, however often it looks', async () => {
  await tell(lock(answer('no')), NOW);
  fake.browser.notifications = {};
  await tell(lock(answer('no')), NOW);
  expect(shown()).toEqual([]);

  await tell(lock(answer('no'), answer('yes', { guardianId: 'nil' })), NOW);
  expect(shown().map(({ title }) => title)).toEqual(['Nil said yes']);
});

it('tells it again when the same guardian answers anew', async () => {
  await tell(lock(answer('no')), NOW);
  await tell(lock(answer('yes', { answeredAt: iso(3) })), NOW);
  expect(shown().map(({ title }) => title)).toEqual(['Mum said no', 'Mum said yes']);
});

it('keeps quiet about a PIN that ran out, and about a request that is over', async () => {
  await tell(lock(answer('yes', { pinUntil: iso(-1) })), NOW);
  const over = requestDto({ status: 'opened', answers: [answer('yes')] });
  await tell(toLock(lockDto({ request: over }), NOW.getTime()), NOW);
  expect(shown()).toEqual([]);
});

it('remembers only the request that waits', async () => {
  await toldItem.set(['older/mum/1', 'request/mum/1']);
  await tell(lock(answer('no')), NOW);
  expect(await toldItem.get()).toEqual(['request/mum/1', `request/mum/${NOW.getTime()}`]);
});
