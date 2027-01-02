import { toLock } from '@dopaminita/frontend-consumer';
import { expect, it } from 'vitest';
import { siteName, siteState } from '@/features/locks/lib/site';
import { at, iso, lockDto, NOW, newsBlock, xBlock } from '@/runtime/__tests__/lock.fixtures';

const site = (host: string, change: Parameters<typeof lockDto>[0] = {}) =>
  siteState(toLock(lockDto(change), NOW.getTime()), host, NOW);
const open = (minutes: number) => ({ openUntil: iso(minutes), openRequestId: 'request' });

it('finds what keeps a site asleep by any of its addresses', () => {
  expect(site('mobile.twitter.com').shut.map(({ name }) => name)).toEqual(['X']);
});

it('knows a site that is none of this lock', () => {
  expect(site('netflix.com')).toEqual({ blocks: [], shut: [], awakeUntil: null });
});

it('is awake until its time is over', () => {
  expect(site('x.com', { blocks: [xBlock(open(15))] })).toMatchObject({
    shut: [],
    awakeUntil: at(15),
  });
  expect(site('x.com', { blocks: [xBlock(open(-1))] })).toMatchObject({ awakeUntil: null });
});

it('takes both blocks that cover a site to wake it, and the first to end puts it to sleep', () => {
  const evenings = (change = {}) =>
    newsBlock({ id: 'evenings', name: 'Evenings', domains: ['x.com'], ...change });

  expect(site('x.com', { blocks: [xBlock(open(15)), evenings()] }).shut).toHaveLength(1);
  expect(site('x.com', { blocks: [xBlock(open(15)), evenings(open(5))] })).toMatchObject({
    shut: [],
    awakeUntil: at(5),
  });
});

it('sleeps nowhere before the guardians have the keys, and nothing will put it to sleep', () => {
  const lock = { isOn: false, lockedAt: null, changesUntil: null };
  expect(site('x.com', { lock })).toMatchObject({ shut: [], awakeUntil: null });
  expect(site('x.com', { lock }).blocks).toHaveLength(1);
});

it('is called what its owner calls it, unless that is two things', () => {
  expect(siteName(site('www.x.com'), 'www.x.com')).toBe('X');
  expect(siteName({ blocks: [] }, 'www.marca.com')).toBe('marca.com');
  const both = site('www.x.com', { blocks: [xBlock(), xBlock({ id: 'two', name: 'Two' })] });
  expect(siteName(both, 'www.x.com')).toBe('x.com');
});
