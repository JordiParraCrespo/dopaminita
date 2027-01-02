import { expect, it } from 'vitest';
import { parseSites } from '@/features/locks/lib/parse-sites';

it.each([
  ['', []],
  ['  \n , ', []],
  ['x.com', ['x.com']],
  ['x.com\ntwitter.com', ['x.com', 'twitter.com']],
  ['x.com, twitter.com;  reddit.com', ['x.com', 'twitter.com', 'reddit.com']],
  // What is copied from the address bar, twice the same once it is understood.
  ['https://www.x.com/home?a=1\nX.com', ['x.com']],
])('reads %j', (text, sites) => {
  expect(parseSites(text)).toEqual({ sites, invalid: null });
});

it('points at the first thing that is no site, and keeps none of it', () => {
  expect(parseSites('x.com\nnot a site\nalso-not')).toEqual({ sites: [], invalid: 'not' });
  expect(parseSites('localhost')).toEqual({ sites: [], invalid: 'localhost' });
});
