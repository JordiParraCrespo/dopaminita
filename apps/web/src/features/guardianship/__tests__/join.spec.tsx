import { AppError, type DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { i18nReady } from '@dopaminita/frontend-web';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { JoinScreen } from '@/features/guardianship/screens/join';

beforeAll(() => i18nReady);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const invite = {
  ownerName: 'Alex',
  name: 'Mum',
  character: 'bruna',
  expiresAt: new Date('2027-01-09T10:00:00Z'),
};
const refuse = (code: string, status: number) => async () =>
  Promise.reject(Object.assign(new AppError({ code, message: code }), { status }));

function show(service: Record<string, unknown> = {}, token = 'token') {
  const guardianship = {
    previewInvite: vi.fn(async () => invite),
    acceptInvite: vi.fn(async () => 'mum'),
    ...service,
  };
  const app = { container: { get: () => guardianship } } as unknown as DopaminitaApp;
  const onJoined = vi.fn();
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <DopaminitaProvider app={app}>
        <JoinScreen token={token} onJoined={onJoined} />
      </DopaminitaProvider>
    </QueryClientProvider>,
  );
  return { ...guardianship, onJoined };
}
const title = (name: string) => screen.findByRole('heading', { name });

it('says who asks, and takes one press to hold the key', async () => {
  const { acceptInvite, onJoined } = show();
  expect(await title('Alex trusts you with the key')).toBeTruthy();
  expect(screen.getByText('You are “Mum”')).toBeTruthy();

  const take = screen.getByRole('button', { name: 'I will hold the key' });
  fireEvent.click(take);
  await waitFor(() => expect(onJoined).toHaveBeenCalledOnce());
  expect(onJoined.mock.calls[0][0]).toBe('mum');
  // The next page may take a moment, and an impatient thumb takes none.
  fireEvent.click(take);
  expect(acceptInvite).toHaveBeenCalledExactlyOnceWith('token', 'en');
});

it.each([
  ['used or unknown', 'GUARDIAN_003', 404, 'This link no longer works'],
  ['too old', 'GUARDIAN_004', 410, 'This link no longer works'],
  ['cut short by a chat', 'VALIDATION', 400, 'This link is not complete'],
])('has no button for an invitation that is %s', async (_, code, status, heading) => {
  show({ previewInvite: refuse(code, status) });
  expect(await title(heading)).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'I will hold the key' })).toBeNull();
});

it('does not ask about a link without a token', async () => {
  const { previewInvite } = show({}, '');
  expect(await title('This link is not complete')).toBeTruthy();
  expect(previewInvite).not.toHaveBeenCalled();
});

it('does not let owners guard themselves', async () => {
  show({ acceptInvite: refuse('GUARDIAN_005', 403) });
  fireEvent.click(await screen.findByRole('button', { name: 'I will hold the key' }));
  expect(await title('Nobody can be their own guardian')).toBeTruthy();
});

it('can be tried again when it was the connection that failed', async () => {
  const previewInvite = vi
    .fn()
    .mockImplementationOnce(refuse('NETWORK_ERROR', 0))
    .mockResolvedValueOnce(invite);
  show({ previewInvite });
  fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await title('Alex trusts you with the key')).toBeTruthy();
});

it('asks to open it in a browser first when another app shows it, and takes a yes all the same', async () => {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 16; wv)');
  const writeText = vi.fn(async () => {});
  Object.assign(navigator, { clipboard: { writeText } });
  const { onJoined } = show();

  expect(await screen.findByText('Open this in your browser first')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Copy the link' }));
  expect(writeText).toHaveBeenCalledExactlyOnceWith(window.location.href);

  fireEvent.click(screen.getByRole('button', { name: 'I will hold the key' }));
  await waitFor(() => expect(onJoined).toHaveBeenCalledOnce());
});

it('says nothing of another app in a browser', async () => {
  show();
  expect(await title('Alex trusts you with the key')).toBeTruthy();
  expect(screen.queryByText('Open this in your browser first')).toBeNull();
});
