import { profileKeys } from '@dopaminita/frontend-consumer/react';
import { AppError, type DopaminitaApp } from '@dopaminita/frontend-core';
import { DopaminitaProvider } from '@dopaminita/frontend-core/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DeleteAccountDialog } from '@/features/profile/dialogs/delete-account';

const signOut = vi.fn();
vi.mock('@/features/profile/hooks/use-sign-out', () => ({ useSignOut: () => ({ signOut }) }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => (key === 'settings.account.deleteWord' ? 'DELETE' : key),
    i18n: { exists: () => false },
  }),
  initReactI18next: { type: '3rdParty', init: () => {} },
}));

beforeEach(() => signOut.mockClear());
afterEach(cleanup);

function open({
  hasPassword,
  deleteAccount = vi.fn(async () => {}),
}: {
  hasPassword: boolean;
  deleteAccount?: ReturnType<typeof vi.fn>;
}) {
  const onClose = vi.fn();
  const app = { container: { get: () => ({ deleteAccount }) } } as unknown as DopaminitaApp;
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(profileKeys.me(), { hasPassword });
  render(
    <QueryClientProvider client={client}>
      <DopaminitaProvider app={app}>
        <DeleteAccountDialog onClose={onClose} />
      </DopaminitaProvider>
    </QueryClientProvider>,
  );
  return { deleteAccount, onClose };
}
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const confirm = () =>
  fireEvent.click(screen.getByRole('button', { name: 'settings.account.deleteConfirm' }));

describe('DeleteAccountDialog', () => {
  it('sends the password, and signs out once the account is gone', async () => {
    const { deleteAccount } = open({ hasPassword: true });
    type('settings.account.deletePassword', 'secret');
    confirm();
    await waitFor(() => expect(signOut).toHaveBeenCalledTimes(1));
    expect(deleteAccount).toHaveBeenCalledWith({ password: 'secret' });
  });

  it('sends nothing without one', async () => {
    const { deleteAccount } = open({ hasPassword: true });
    confirm();
    const field = screen.getByLabelText('settings.account.deletePassword');
    await waitFor(() => expect(field.getAttribute('aria-invalid')).toBe('true'));
    expect(deleteAccount).not.toHaveBeenCalled();
  });

  it('stays open and says why when the password is wrong', async () => {
    const wrong = new AppError({ code: 'PROFILE_002', message: 'Incorrect password' });
    const { onClose } = open({
      hasPassword: true,
      deleteAccount: vi.fn(async () => Promise.reject(wrong)),
    });
    type('settings.account.deletePassword', 'guess');
    confirm();
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(signOut).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('asks for a word where there is no password, however it is typed', async () => {
    const { deleteAccount } = open({ hasPassword: false });
    const label = 'settings.account.deleteTyped';
    type(label, 'nope');
    confirm();
    await waitFor(() =>
      expect(screen.getByLabelText(label).getAttribute('aria-invalid')).toBe('true'),
    );
    expect(deleteAccount).not.toHaveBeenCalled();

    type(label, ' delete ');
    confirm();
    await waitFor(() => expect(deleteAccount).toHaveBeenCalledWith({ password: undefined }));
  });
});
