import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { i18nReady } from '../../i18n';
import type { ThingView } from '../lib/lock-views';
import { AskForm } from './ask-form';

beforeAll(() => i18nReady);
afterEach(cleanup);

const x: ThingView = { id: 'x', name: 'X', service: 'x' };
const instagram: ThingView = { id: 'ig', name: 'Instagram', service: 'instagram' };

const show = (props: Partial<Parameters<typeof AskForm>[0]> = {}) => {
  const onAsk = vi.fn();
  const form = (more: Partial<Parameters<typeof AskForm>[0]> = {}) => (
    <AskForm
      things={[x, instagram]}
      isPending={false}
      problem={null}
      onAsk={onAsk}
      {...props}
      {...more}
    />
  );
  const view = render(form());
  return {
    onAsk,
    change: (more: Partial<Parameters<typeof AskForm>[0]>) => view.rerender(form(more)),
  };
};
const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));
const send = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Ask my guardians' });

describe('AskForm', () => {
  it('asks for what was chosen, for how long and why', () => {
    const { onAsk } = show();
    expect(send().disabled).toBe(true);

    press('X');
    press('Instagram');
    press('30 min');
    fireEvent.change(screen.getByLabelText('Why do you want it?'), {
      target: { value: '  A friend sent me a thread  ' },
    });
    fireEvent.click(send());

    expect(onAsk).toHaveBeenCalledExactlyOnceWith({
      kind: 'open',
      blockIds: ['x', 'ig'],
      minutes: 30,
      reason: 'A friend sent me a thread',
    });
  });

  it('has the only thing there is chosen, and the one it was opened for', () => {
    const only = show({ things: [x] });
    fireEvent.click(send());
    expect(only.onAsk).toHaveBeenCalledWith(expect.objectContaining({ blockIds: ['x'] }));
    cleanup();

    const named = show({ initialThingIds: ['ig'] });
    fireEvent.click(send());
    expect(named.onAsk).toHaveBeenCalledWith(expect.objectContaining({ blockIds: ['ig'] }));
  });

  it('does not ask for something that opened or went while this was being written', () => {
    const { onAsk, change } = show({ initialThingIds: ['x'] });
    change({ things: [instagram] });
    expect(send().disabled).toBe(true);

    press('Instagram');
    fireEvent.click(send());
    expect(onAsk).toHaveBeenCalledWith(expect.objectContaining({ blockIds: ['ig'] }));
  });

  it('asks for the rules or for an app, never for both', () => {
    const { onAsk } = show({ canAskForRules: true });
    press('X');
    press('Change the rules');
    expect(screen.queryByRole('button', { name: '30 min' })).toBeNull();
    fireEvent.click(send());
    expect(onAsk).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: 'change', blockIds: [] }),
    );

    press('Instagram');
    fireEvent.click(send());
    expect(onAsk).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: 'open', blockIds: ['x', 'ig'] }),
    );
  });

  it('waits for its answer before it can be sent again, and says what went wrong', () => {
    const { change } = show({ initialThingIds: ['x'] });
    change({ isPending: true });
    expect(send().disabled).toBe(true);

    change({ problem: 'You already asked for something.' });
    expect(screen.getByRole('alert').textContent).toContain('You already asked for something.');
    expect(send().disabled).toBe(false);
  });
});
