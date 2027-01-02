import assert from 'node:assert/strict';
import { test } from 'node:test';
import { localConfig } from './xcconfig.mjs';

const settings = (env) => localConfig(env).split('\n').slice(1).filter(Boolean);

test('an address keeps its two slashes, which would start a comment', () => {
  assert.deepEqual(settings({ IOS_API_URL: 'https://app.example.com' }), [
    'DOPAMINITA_API_URL = https:/$()/app.example.com',
  ]);
});

test('what is empty or missing stays as it is', () => {
  assert.deepEqual(settings({ IOS_TEAM_ID: '', IOS_BUNDLE_ID: '  ', PATH: '/bin' }), []);
});

test('every setting has its name in the project', () => {
  const env = { IOS_TEAM_ID: 'A', IOS_BUNDLE_ID: 'b', IOS_API_URL: 'c', IOS_WEB_URL: 'd' };
  assert.deepEqual(settings(env), [
    'DEVELOPMENT_TEAM = A',
    'DOPAMINITA_BUNDLE_ID = b',
    'DOPAMINITA_API_URL = c',
    'DOPAMINITA_WEB_URL = d',
  ]);
});
