import { I18nService } from '@dopaminita/backend-i18n';
import en from '@dopaminita/translations/en/index.json';
import es from '@dopaminita/translations/es/index.json';
import { Logger } from '@nestjs/common';
import type { Job } from 'bullmq';
import { None, Some } from 'oxide.ts';
import { describe, expect, it, vi } from 'vitest';
import type { GuardianRepositoryPort } from '../../guardians/database/guardian.repository.port';
import type { GuardianDeviceRepositoryPort } from '../../guardians/database/guardian-device.repository.port';
import type { PushOutcome } from '../application/push-sender.port';
import type { NoteJob } from '../infrastructure/note-queue.adapter';
import { NotesProcessor } from '../infrastructure/notes.processor';

const note = { title: 'T', body: 'B', url: 'https://example.com/g/mum', tag: 'request-1' };

function setup(outcomes: PushOutcome[], email: string | null = 'mum@example.com') {
  const send = vi.fn();
  for (const outcome of outcomes) send.mockResolvedValueOnce(outcome);
  const devices = {
    findPushTargets: vi.fn().mockResolvedValue(
      outcomes.map((_, index) => ({
        deviceId: `browser-${index}`,
        endpoint: '',
        p256dh: '',
        auth: '',
      })),
    ),
    forgetPush: vi.fn(),
  };
  const guardians = { findOne: vi.fn().mockResolvedValue(Some({ email, locale: 'es' })) };
  const mail = { send: vi.fn() };
  const processor = new NotesProcessor(
    { send },
    devices as unknown as GuardianDeviceRepositoryPort,
    guardians as unknown as GuardianRepositoryPort,
    mail,
    new I18nService({ bundles: { en, es }, defaultLocale: 'en' }),
  );
  const run = (attemptsMade = 0, reader?: NoteJob['reader']) =>
    processor.process({
      data: { guardianId: 'mum', note, reader },
      attemptsMade,
      opts: { attempts: 5 },
    } as Job<NoteJob>);
  return { run, send, devices, guardians, mail, processor };
}

describe('NotesProcessor', () => {
  it('rings every browser, and is done when one of them took it', async () => {
    const { run, send, mail } = setup(['sent', 'failed', 'sent']);
    await run();
    expect(send).toHaveBeenCalledTimes(3);
    expect(mail.send).not.toHaveBeenCalled();
  });

  it('tries again while none took it, and writes when it gives up', async () => {
    const first = setup(['failed']);
    await expect(first.run(0)).rejects.toThrow('No browser took the note');
    expect(first.mail.send).not.toHaveBeenCalled();
    const last = setup(['failed']);
    await last.run(4);
    expect(last.mail.send).toHaveBeenCalledWith({
      to: 'mum@example.com',
      locale: 'es',
      title: 'T',
      body: 'B',
      action: 'Abrir mi página',
      helper: 'Ábrelo donde aceptaste la llave.',
      url: note.url,
    });
  });

  it('forgets the browsers that are gone and writes at once when none is left', async () => {
    const { run, devices, mail } = setup(['gone', 'gone']);
    await run();
    expect(devices.forgetPush.mock.calls).toEqual([['browser-0'], ['browser-1']]);
    expect(mail.send).toHaveBeenCalledTimes(1);
  });

  it('reaches a guardian who is gone where the note says, and looks nobody up', async () => {
    const reader = {
      locale: 'es' as const,
      email: 'mum@example.com',
      targets: [{ deviceId: 'phone', endpoint: '', p256dh: '', auth: '' }],
    };
    const { run, send, devices, guardians, mail } = setup(['gone']);
    await run(0, reader);
    expect(send).toHaveBeenCalledWith(reader.targets[0], note);
    expect(mail.send).toHaveBeenCalledWith(expect.objectContaining({ to: reader.email }));
    expect(devices.findPushTargets).not.toHaveBeenCalled();
    expect(guardians.findOne).not.toHaveBeenCalled();
  });

  it('has nobody to write to without an address, or when the guardian left', async () => {
    const silent = setup([], null);
    await silent.run();
    expect(silent.mail.send).not.toHaveBeenCalled();
    const left = setup([]);
    left.guardians.findOne.mockResolvedValue(None);
    await left.run();
    expect(left.mail.send).not.toHaveBeenCalled();
  });

  it('logs a note it gave up on once, without what it said', () => {
    const { processor } = setup([]);
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    for (const attemptsMade of [1, 2, 3, 4, 5]) {
      const job = {
        id: '7',
        data: { guardianId: 'mum', note },
        attemptsMade,
        opts: { attempts: 5 },
      };
      processor.onFailed(job as Job<NoteJob>, new Error('The database is away'));
    }
    processor.onFailed(undefined, new Error('Nobody knows which'));
    expect(error.mock.calls).toEqual([
      ['Note 7 was not delivered after 5 attempts: The database is away'],
    ]);
    error.mockRestore();
  });
});
