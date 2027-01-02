import { GuardianshipEntity } from '@dopaminita/frontend-consumer';
import type { DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { i18nReady } from '@dopaminita/frontend-web';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { pushReadiness } from '@/features/guardianship/lib/push';
import { AlertsCard } from '@/features/guardianship/sections/alerts-card';

vi.mock('@/features/guardianship/lib/push', () => ({ pushReadiness: vi.fn() }));
beforeAll(() => i18nReady);
afterEach(cleanup);

function show(
  readiness: ReturnType<typeof pushReadiness>,
  { pushKey = 'key', hasPush = false }: { pushKey?: string | null; hasPush?: boolean } = {},
) {
  vi.mocked(pushReadiness).mockReturnValue(readiness);
  const page = new GuardianshipEntity(
    { id: 'mum', name: 'Mum', character: 'bruna', locale: 'en', email: null, hasPush },
    'Alex',
    true,
    new Date(),
    null,
    [],
    null,
    [],
    [],
    [],
    pushKey,
    0,
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <DopaminitaProvider app={{ container: { get: () => ({}) } } as unknown as DopaminitaApp}>
        <AlertsCard page={page} />
      </DopaminitaProvider>
    </QueryClientProvider>,
  );
}
const turnOn = () => screen.queryByRole('button', { name: 'Turn on notifications' });

it('offers notifications first, and an email beside them', () => {
  show('ready');
  expect(turnOn()).not.toBeNull();
  expect(screen.getByText('Or get an email')).toBeTruthy();
});

it('says what an iPhone needs first, and offers nothing it would refuse', () => {
  show('install');
  expect(turnOn()).toBeNull();
  expect(screen.getByText(/Tap Share/)).toBeTruthy();
  expect(screen.getByText('Choose “Add to Home Screen”')).toBeTruthy();
});

it.each([
  ['in a browser', 'blocked', /next to the address/],
  [
    'on a Home Screen, where there is no address',
    'blockedOnIos',
    /in Settings, under Notifications/,
  ],
] as const)('says where to allow them once they were refused %s', (_, readiness, place) => {
  show(readiness);
  expect(turnOn()).toBeNull();
  expect(screen.getByText(place)).toBeTruthy();
});

it.each([
  ['a browser without notifications', 'unsupported', 'key'],
  ['a server that cannot send them', 'ready', null],
] as const)(
  'does not ask %s to turn them on, and offers the email instead',
  (_, readiness, key) => {
    show(readiness, { pushKey: key });
    expect(turnOn()).toBeNull();
    expect(screen.queryByText(/Turn on notifications/)).toBeNull();
    expect(screen.getByText('I cannot send notifications to this browser.')).toBeTruthy();
    expect(screen.getByText('Get an email instead')).toBeTruthy();
  },
);

it('turns them off where they are on', () => {
  show('ready', { hasPush: true });
  expect(turnOn()).toBeNull();
  expect(screen.getByRole('button', { name: 'Turn off here' })).toBeTruthy();
});
