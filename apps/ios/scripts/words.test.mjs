import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickNames, pickWords } from './words.mjs';

const words = {
  lock: { title: 'The lock', count_one: '1 app', count_other: '{{count}} apps' },
  replies: { walk: 'Take a walk', later: 'Later' },
  iphone: { widget: { name: 'The lock' } },
};

test('takes only what the Swift asks for', () => {
  const { picked, missing } = pickWords('Text(copy("lock.title"))', words);
  assert.deepEqual(picked, { 'lock.title': 'The lock' });
  assert.deepEqual(missing, []);
});

test('a key with a count brings the words for one and for several', () => {
  const { picked } = pickWords('copy("lock.count", count: 2)', words);
  assert.deepEqual(Object.keys(picked), ['lock.count_one', 'lock.count_other']);
});

test('a key with a hole brings everything that fits', () => {
  const { picked } = pickWords('copy("replies.\\(name)")', words);
  assert.deepEqual(Object.keys(picked), ['replies.later', 'replies.walk']);
});

test('a key on the next line counts, and one without words is missing', () => {
  const { picked, missing } = pickWords('copy(\n  "lock.title") + copy("lock.nothing")', words);
  assert.deepEqual(Object.keys(picked), ['lock.title']);
  assert.deepEqual(missing, ['lock.nothing']);
});

test('the names iOS reads by itself are those nobody asks for with copy', () => {
  const swift = '.displayName("iphone.widget.name") copy("iphone.widget.other")';
  assert.deepEqual(pickNames(swift, words), {
    names: [['iphone.widget.name', 'The lock']],
    missing: [],
  });
  assert.deepEqual(pickNames('"iphone.widget.gone"', words).missing, ['iphone.widget.gone']);
});
