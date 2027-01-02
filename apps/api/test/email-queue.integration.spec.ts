import { EmailService } from '@dopaminita/backend-email';
import { once } from '@dopaminita/backend-queue';
import { QUEUE_NAMES } from '@dopaminita/shared';
import { getQueueToken } from '@nestjs/bullmq';
import type { Job, Queue } from 'bullmq';
import { type BootedApp, bootApp, signUp } from './booted-app';
import { tracesOf } from './traces';

/**
 * What becomes of an email of the two producers, the one Nest injects and
 * Better Auth's: on the booted application and a real Redis, because the
 * options are read by the worker from the job itself.
 */
describe('The email queue (integration)', () => {
  let booted: BootedApp;
  let injected: Queue;

  beforeAll(async () => {
    booted = await bootApp();
    injected = booted.app.get<Queue>(getQueueToken(QUEUE_NAMES.EMAIL));
  }, 180000);

  afterAll(async () => {
    await booted?.stop();
  });

  /** The job once the worker has tried it, whatever came of it. */
  async function tried(job: Job): Promise<Job> {
    for (;;) {
      const current = await injected.getJob(job.id as string);
      if (!current) throw new Error('The job was removed');
      if (current.attemptsMade > 0 && !(await current.isActive())) return current;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  it.each(['injected', 'better-auth'])(
    'keeps an email the worker could not send for another attempt (%s)',
    async (producer) => {
      const { emailQueue } = await import('../src/auth/infrastructure/email-queue.util');
      const queue = producer === 'injected' ? injected : emailQueue;

      const job = await tried(await queue.add('receipt', { to: 'ana@example.com' }));

      expect(job.failedReason).toBe('Unknown email job: receipt');
      expect(await job.getState()).toBe('delayed');
    },
  );

  const receipt = { to: 'nobody@example.com', url: 'https://example.com/reset' };
  /** The job is over and deleted, whatever came of it. */
  const over = async ({ id }: Job) => {
    await vi.waitFor(async () => expect(await injected.getJob(String(id))).toBeUndefined(), 5000);
  };

  it('keeps nothing of an email that was sent, nor of one given up', async () => {
    const send = vi.spyOn(booted.app.get(EmailService), 'send').mockResolvedValue();
    await over(await injected.add('password-reset', receipt));
    expect(send).toHaveBeenCalledTimes(1);

    send.mockRejectedValue(new Error('The mail server did not take an email: EENVELOPE 550'));
    await over(await injected.add('password-reset', receipt, { attempts: 1 }));
    expect(send).toHaveBeenCalledTimes(2);

    expect(await tracesOf(receipt.to, booted)).toEqual([]);
    send.mockRestore();
  });

  it('keeps nobody waiting who signs up or forgot a password while Redis does not answer', async () => {
    const send = vi.spyOn(booted.app.get(EmailService), 'send').mockResolvedValue();
    const thaw = await booted.freezeRedis();
    let email = '';
    try {
      ({ email } = await signUp(booted.baseUrl, 'patient'));
      const asked = await fetch(`${booted.baseUrl}/api/auth/request-password-reset`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      expect(asked.status).toBe(200);
      expect(send).not.toHaveBeenCalled();
    } finally {
      await thaw();
    }
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(2), 10_000);
    expect(send.mock.calls.map(([, to]) => to)).toEqual([email, email]);
    send.mockRestore();
  });

  it('takes a second one with the same id for a copy, though nothing is left of the first', async () => {
    const send = vi.spyOn(booted.app.get(EmailService), 'send').mockResolvedValue();
    const id = 'row-1';
    await over(await injected.add('password-reset', receipt, once(id)));
    await injected.add('password-reset', receipt, once(id));
    await over(await injected.add('password-reset', receipt, once('row-2')));

    expect(send).toHaveBeenCalledTimes(2);
    send.mockRestore();
  });
});
