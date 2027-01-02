import { randomUUID } from 'node:crypto';
import { CommandBus } from '@nestjs/cqrs';
import { ReportMissingDevicesCommand } from '../src/devices/commands/report-missing-devices/report-missing-devices.command';
import type { GuardianPageResponseDto } from '../src/home/dtos/guardian-page.response.dto';
import type { LockResponseDto } from '../src/home/dtos/lock.response.dto';
import { type BootedApp, bootApp } from './booted-app';
import { type Guardian, LockWorld, type Owner } from './lock-world';
import { tracesOf } from './traces';

/**
 * The product, from the first block to the last PIN, over the real API: what
 * the web page, the extension and the iPhone app rely on, and what a person
 * who wants out at two in the morning must not be able to do.
 */
describe('A lock whose keys friends hold (integration)', () => {
  let booted: BootedApp;
  let world: LockWorld;

  beforeAll(async () => {
    booted = await bootApp({
      VAPID_PUBLIC_KEY:
        'BEW9pml7w00S844sdFvyJg9hKan9oeYrz6e8ovvgDrbZNu8wIyVUnJOS1KVGFdDGh2pbbvE98yFLKIEGPbMc8Lg',
      VAPID_PRIVATE_KEY: '6rDvYanb0BavX24l2kbxd3m6285buk-tqAt1QDqlDRk',
      VAPID_SUBJECT: 'mailto:push@example.com',
    });
    world = new LockWorld(booted);
  }, 180000);

  afterAll(async () => {
    world?.restore();
    await booted?.stop();
  });

  beforeEach(() => {
    world.pushStatus = 201;
  });

  const lockOf = async (owner: Owner) => (await owner.call<LockResponseDto>('GET', '/lock')).body;
  const pageOf = async ({ id, call }: Guardian) =>
    (await call<GuardianPageResponseDto>('GET', `/guardian/${id}`)).body;
  const ask = async (owner: Owner, blockIds: string[], more: object = {}) =>
    (
      await owner.call<{ id: string }>('POST', '/requests', {
        kind: 'open',
        blockIds,
        minutes: 30,
        source: 'web',
        ...more,
      })
    ).body.id;
  const approve = async ({ id, call }: Guardian, requestId: string) =>
    (await call<{ pin: string }>('POST', `/guardian/${id}/requests/${requestId}/approve`)).body.pin;
  const wrong = (pin: string) => String((Number(pin) + 1) % 10_000).padStart(4, '0');
  /** Opens a change window, which is what loosening anything needs. */
  const allowChanges = async (owner: Owner, guardian: Guardian) => {
    const id = await ask(owner, [], { kind: 'change' });
    await owner.call('POST', `/requests/${id}/open`, { pin: await approve(guardian, id) });
    return id;
  };

  describe('setting it up', () => {
    it('blocks nothing and asks nobody until the keys are handed over', async () => {
      const owner = await world.owner();
      const empty = await lockOf(owner);
      expect(empty.lock).toEqual({ isOn: false, lockedAt: null, changesUntil: null });
      expect(empty).toMatchObject({ blocks: [], guardians: [], request: null, devices: [] });
      // A browser that was locked with one account tells it from the next one by this.
      expect(empty.ownerId).toBe(owner.id);

      const x = await owner.call<{ id: string }>('POST', '/blocks', { name: 'X', service: 'x' });
      expect(x.status).toBe(201);
      expect((await lockOf(owner)).blocks).toMatchObject([
        { name: 'X', domains: ['x.com', 'twitter.com'], openUntil: null, onPhone: false },
      ]);
      const body = { kind: 'open', blockIds: [x.body.id], source: 'web' };
      expect(await owner.call('POST', '/requests', body)).toMatchObject({
        status: 409,
        body: { code: 'REQUEST_008' },
      });
      // Nobody has accepted: a lock whose keys nobody holds would open for nobody.
      expect(await owner.call('POST', '/lock/hand-over')).toMatchObject({
        status: 409,
        body: { code: 'LOCK_005' },
      });
    });

    it('refuses the same service twice, and a list that is too long', async () => {
      const owner = await world.owner();
      const x = { name: 'X', service: 'x' };
      await owner.call('POST', '/blocks', x);
      expect((await owner.call('POST', '/blocks', x)).body).toMatchObject({ code: 'LOCK_003' });

      const custom = (name: string) => ({ name, service: 'custom', domains: [`${name}.example`] });
      const names = Array.from({ length: 30 }, (_, index) => `site${index}`);
      const answers = await Promise.all(
        names.map((name) => owner.call('POST', '/blocks', custom(name))),
      );
      // One place was taken, and the thirty arrived at once.
      expect(answers.filter(({ status }) => status === 201)).toHaveLength(29);
      expect(answers.find(({ status }) => status !== 201)?.body).toMatchObject({
        code: 'LOCK_004',
      });
    });

    /** Somebody asked to hold the key, and each time they say yes, the browser that did. */
    async function invited() {
      const owner = await world.owner();
      const { body } = await owner.call<{ id: string; url: string }>('POST', '/guardians', {
        name: 'Mum',
        character: 'bruna',
      });
      const accept = async (url = body.url) => {
        const answer = { token: url.split('#')[1], locale: 'en' };
        const said = await world.call()('POST', '/invites/accept', answer);
        const cookie = said.headers.get('set-cookie') ?? '';
        const call = world.call({ cookie: cookie.split(';')[0] });
        return { said, cookie, open: () => call('GET', `/guardian/${body.id}`) };
      };
      return { owner, ...body, token: body.url.split('#')[1], accept };
    }

    it('seats one browser per invitation, and never the owner’s own', async () => {
      const { owner, id, url, token, accept } = await invited();
      expect(url).toMatch(/^http:\/\/localhost:3000\/g\/join#[\w-]{43}$/);
      const anyone = world.call();

      expect((await anyone('POST', '/invites/preview', { token })).body).toMatchObject({
        ownerName: 'Some',
        name: 'Mum',
        character: 'bruna',
      });
      const own = await owner.call('POST', '/invites/accept', { token, locale: 'en' });
      expect(own).toMatchObject({ status: 403, body: { code: 'GUARDIAN_005' } });

      const both = await Promise.all([accept(), accept()]);
      expect(both[0].cookie).toContain(`Path=/api/v1/guardian/${id};`);
      expect(both[0].cookie).toContain('HttpOnly');
      expect(both[0].cookie).toContain('SameSite=Lax');

      const arrivals = await Promise.all(both.map(({ open }) => open()));
      expect(arrivals.map(({ status }) => status).sort()).toEqual([200, 401]);
      const isGone = { status: 404, body: { code: 'GUARDIAN_003' } };
      expect(await anyone('POST', '/invites/preview', { token })).toMatchObject(isGone);
      expect((await accept()).said).toMatchObject(isGone);
      expect((await lockOf(owner)).guardians[0].browsers).toHaveLength(1);
    });

    it('keeps the link good until the browser that accepted comes with its cookie', async () => {
      const { owner, token, accept } = await invited();
      // The answer got lost, or the browser keeps no cookies.
      expect((await accept()).said.status).toBe(200);
      const waiting = { joinedAt: null, inviteExpiresAt: expect.any(String), browsers: [] };
      expect((await lockOf(owner)).guardians).toMatchObject([waiting]);
      await owner.call('POST', '/blocks', { name: 'X', service: 'x' });
      const alone = await owner.call('POST', '/lock/hand-over');
      expect(alone.status).toBe(409);

      const preview = await world.call()('POST', '/invites/preview', { token });
      expect(preview).toMatchObject({ status: 200, body: { name: 'Mum' } });
      const again = await accept();
      expect((await again.open()).status).toBe(200);
      const [mum] = (await lockOf(owner)).guardians;
      expect(mum).toMatchObject({ joinedAt: expect.any(String), inviteExpiresAt: null });
      expect(mum.browsers).toHaveLength(1);
      expect((await owner.call('POST', '/lock/hand-over')).status).toBe(204);
    });

    it('lets in everything a page asks for at once, and tells of its guardian once', async () => {
      const { owner, accept } = await invited();
      const { open } = await accept();
      const answers = await Promise.all([open(), open(), open(), open()]);
      expect(answers.map(({ status }) => status)).toEqual([200, 200, 200, 200]);
      await world.settled();
      const { body } = await owner.call<{ items: { type: string }[] }>('GET', '/activity');
      expect(body.items.filter(({ type }) => type === 'guardian.joined')).toHaveLength(1);
    });

    it('turns away a browser that accepted a link which was replaced since', async () => {
      const { owner, id, accept } = await invited();
      const old = await accept();
      const renewed = await owner.call<{ url: string }>('POST', `/guardians/${id}/invite`);
      expect(await old.open()).toMatchObject({ status: 401, body: { code: 'GUARDIAN_006' } });
      expect((await (await accept(renewed.body.url)).open()).status).toBe(200);
      expect((await old.open()).status).toBe(401);
    });

    it('lets an invitation run out', async () => {
      const owner = await world.owner();
      const { body } = await owner.call<{ id: string; url: string }>('POST', '/guardians', {
        name: 'Nil',
        character: 'nil',
      });
      await booted.dataSource.query(
        `UPDATE "guardian" SET "inviteExpiresAt" = now() - interval '1 second' WHERE "id" = $1`,
        [body.id],
      );
      const accept = { token: body.url.split('#')[1], locale: 'en' };
      expect(await world.call()('POST', '/invites/accept', accept)).toMatchObject({
        status: 410,
        body: { code: 'GUARDIAN_004' },
      });
      expect((await lockOf(owner)).guardians).toMatchObject([
        { joinedAt: null, inviteExpiresAt: null },
      ]);
    });

    it('tells the guardians when they get the keys, each in their language', async () => {
      const owner = await world.owner();
      await owner.call('POST', '/blocks', { name: 'X', service: 'x' });
      const mum = await world.guardian(owner, 'Mum', { locale: 'es' });
      const nil = await world.guardian(owner, 'Nil');
      await world.settled();
      // While it is being set up nobody is bothered with who else was asked.
      expect([mum.notes, nil.notes]).toEqual([[], []]);

      await owner.call('POST', '/lock/hand-over');
      await world.settled();
      expect(mum.notes).toMatchObject([{ title: 'Ya tienes la llave de Some', tag: 'lock' }]);
      expect(nil.notes).toMatchObject([
        { title: 'You hold Some’s key now', url: `http://localhost:3000/g/${nil.id}` },
      ]);
    });
  });

  describe('asking for a PIN', () => {
    it('opens for the time asked with the PIN a guardian reads out', async () => {
      const { owner, x, guardians } = await world.locked('Mum', 'Nil');
      const [mum, nil] = guardians;
      const id = await ask(owner, [x], { reason: 'A friend sent me a thread' });
      await world.settled();
      expect(mum.notes).toEqual([
        {
          title: 'Some wants to open X',
          body: 'For 30 minutes: “A friend sent me a thread”',
          tag: `request-${id}`,
          url: `http://localhost:3000/g/${mum.id}`,
        },
      ]);
      expect((await pageOf(mum)).request).toMatchObject({
        id,
        status: 'waiting',
        blocks: [{ name: 'X', service: 'x' }],
        reason: 'A friend sent me a thread',
        answers: [],
      });

      const pin = await approve(mum, id);
      expect(pin).toMatch(/^\d{4}$/);
      const waiting = await lockOf(owner);
      expect(waiting.request?.answers).toMatchObject([{ guardianId: mum.id, answer: 'yes' }]);
      expect(waiting.request?.answers[0].pinUntil).toEqual(expect.any(String));
      // The owner sees that there is a PIN, never the PIN.
      expect(JSON.stringify(waiting)).not.toContain(pin);
      expect(waiting.blocks[0].openUntil).toBeNull();

      expect((await owner.call('POST', `/requests/${id}/open`, { pin })).status).toBe(204);
      const open = await lockOf(owner);
      const left = Date.parse(String(open.blocks[0].openUntil)) - Date.parse(String(open.now));
      expect(left / 60_000).toBeGreaterThan(29.8);
      expect(left / 60_000).toBeLessThanOrEqual(30);
      expect(open.request).toMatchObject({ status: 'opened', openedBy: 'pin' });

      await world.settled();
      // Mum knows: it was her PIN. Nil can stop looking for the phone.
      expect(mum.notes).toHaveLength(1);
      expect(nil.notes.at(-1)).toMatchObject({
        title: 'Some opened X',
        body: 'Mum gave the PIN. It locks again in 30 minutes.',
        tag: `request-${id}`,
      });
      // A PIN works once.
      expect((await owner.call('POST', `/requests/${id}/open`, { pin })).body).toMatchObject({
        code: 'REQUEST_003',
      });
    });

    it('has one request wait at a time, even when two are made at once', async () => {
      const { owner, x } = await world.locked('Mum');
      const body = { kind: 'open', blockIds: [x], source: 'chrome' };
      const answers = await Promise.all([
        owner.call('POST', '/requests', body),
        owner.call('POST', '/requests', body),
      ]);
      expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
      expect(answers.find(({ status }) => status === 409)?.body).toMatchObject({
        code: 'REQUEST_002',
      });
    });

    it('burns the PIN after five wrong guesses, however fast they come', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const id = await ask(owner, [x]);
      expect(
        (await owner.call('POST', `/requests/${id}/open`, { pin: '0000' })).body,
      ).toMatchObject({ code: 'REQUEST_005' });
      const pin = await approve(guardians[0], id);
      const guesses = Array.from({ length: 12 }, () =>
        owner.call<{ code: string; attemptsLeft?: number }>('POST', `/requests/${id}/open`, {
          pin: wrong(pin),
        }),
      );
      const codes = (await Promise.all(guesses)).map(({ body }) => body);
      const tried = codes.filter(({ code }) => code === 'REQUEST_004');
      expect(tried.map(({ attemptsLeft }) => attemptsLeft).sort()).toEqual([0, 1, 2, 3, 4]);
      expect(codes.filter(({ code }) => code === 'REQUEST_005')).toHaveLength(7);

      expect((await owner.call('POST', `/requests/${id}/open`, { pin })).body).toMatchObject({
        code: 'REQUEST_005',
      });
      const next = await approve(guardians[0], id);
      expect((await owner.call('POST', `/requests/${id}/open`, { pin: next })).status).toBe(204);
    });

    it('ends a PIN after ten minutes, and when its guardian gives another', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const id = await ask(owner, [x]);
      const first = await approve(guardians[0], id);
      let second = await approve(guardians[0], id);
      while (second === first) second = await approve(guardians[0], id);
      expect((await owner.call('POST', `/requests/${id}/open`, { pin: first })).body).toMatchObject(
        {
          code: 'REQUEST_004',
          attemptsLeft: 4,
        },
      );
      await booted.dataSource.query(
        `UPDATE "request_answer" SET "pinExpiresAt" = now() WHERE "requestId" = $1`,
        [id],
      );
      expect(
        (await owner.call('POST', `/requests/${id}/open`, { pin: second })).body,
      ).toMatchObject({ code: 'REQUEST_005' });
    });

    it('takes a PIN for its own request only', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const first = await ask(owner, [x]);
      const old = await approve(guardians[0], first);
      await owner.call('POST', `/requests/${first}/cancel`);
      const second = await ask(owner, [x]);
      let fresh = await approve(guardians[0], second);
      while (fresh === old) fresh = await approve(guardians[0], second);
      expect((await owner.call('POST', `/requests/${second}/open`, { pin: old })).status).toBe(403);
    });

    it('goes on waiting after one no, and ends once everybody said no', async () => {
      const { owner, x, guardians } = await world.locked('Mum', 'Nil');
      const [mum, nil] = guardians;
      const id = await ask(owner, [x]);
      const no = (guardian: Guardian, message: string) =>
        guardian.call('POST', `/guardian/${guardian.id}/requests/${id}/decline`, { message });
      expect((await no(mum, 'later')).status).toBe(204);
      expect((await lockOf(owner)).request).toMatchObject({
        status: 'waiting',
        aloneAt: null,
        answers: [{ guardianId: mum.id, answer: 'no', message: 'later', pinUntil: null }],
      });
      await no(nil, 'Go to bed');
      expect((await lockOf(owner)).request?.status).toBe('declined');
      // Too late for a change of heart; asking again is the way.
      const late = await mum.call('POST', `/guardian/${mum.id}/requests/${id}/approve`);
      expect(late).toMatchObject({ status: 409, body: { code: 'REQUEST_003' } });
      expect(await ask(owner, [x])).toEqual(expect.any(String));
    });

    it('takes back the PIN of a guardian who changes their mind', async () => {
      const { owner, x, guardians } = await world.locked('Mum', 'Nil');
      const [mum] = guardians;
      const id = await ask(owner, [x]);
      const pin = await approve(mum, id);
      await mum.call('POST', `/guardian/${mum.id}/requests/${id}/decline`, {});
      expect((await owner.call('POST', `/requests/${id}/open`, { pin })).body).toMatchObject({
        code: 'REQUEST_005',
      });
    });

    it('opens without a PIN after a day of silence, and not when somebody said no', async () => {
      const { owner, x, guardians } = await world.locked('Mum', 'Nil');
      const [mum, nil] = guardians;
      const tomorrow = (id: string) =>
        booted.dataSource.query(`UPDATE "request" SET "aloneAt" = now() WHERE "id" = $1`, [id]);

      const id = await ask(owner, [x]);
      const early = await owner.call('POST', `/requests/${id}/open`, {});
      expect(early).toMatchObject({ status: 403, body: { code: 'REQUEST_006' } });
      expect(early.body).toHaveProperty('aloneAt', expect.any(String));
      await tomorrow(id);
      expect((await owner.call('POST', `/requests/${id}/open`, {})).status).toBe(204);
      await world.settled();
      for (const { notes } of [mum, nil]) {
        expect(notes.at(-1)?.title).toBe('Some opened X without a PIN');
      }

      const second = await ask(owner, [x]);
      await mum.call('POST', `/guardian/${mum.id}/requests/${second}/decline`, {});
      await tomorrow(second);
      expect(await owner.call('POST', `/requests/${second}/open`, {})).toMatchObject({
        status: 403,
        body: { code: 'REQUEST_006', aloneAt: null },
      });
    });

    it('reminds those who have not answered, once every ten minutes', async () => {
      const { owner, x, guardians } = await world.locked('Mum', 'Nil');
      const [mum, nil] = guardians;
      const id = await ask(owner, [x]);
      await mum.call('POST', `/guardian/${mum.id}/requests/${id}/decline`, {});
      const soon = await owner.call('POST', `/requests/${id}/nudge`);
      expect(soon).toMatchObject({ status: 429, body: { code: 'REQUEST_007' } });
      await booted.dataSource.query(
        `UPDATE "request" SET "createdAt" = now() - interval '10 minutes' WHERE "id" = $1`,
        [id],
      );
      const answers = await Promise.all([
        owner.call('POST', `/requests/${id}/nudge`),
        owner.call('POST', `/requests/${id}/nudge`),
      ]);
      expect(answers.map(({ status }) => status).sort()).toEqual([204, 429]);
      await world.settled();
      expect(mum.notes).toHaveLength(1);
      expect(nil.notes.map(({ title }) => title)).toEqual([
        'Some wants to open X',
        'Some is still waiting for you',
      ]);
    });

    it('locks again early when asked to', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const id = await ask(owner, [x]);
      await owner.call('POST', `/requests/${id}/open`, { pin: await approve(guardians[0], id) });
      expect((await owner.call('POST', `/requests/${id}/close`)).status).toBe(204);
      expect((await lockOf(owner)).blocks[0].openUntil).toBeNull();
      // Again is harmless: Chrome and the iPhone may both do it.
      expect((await owner.call('POST', `/requests/${id}/close`)).status).toBe(204);
    });

    it('opens only what was asked for, until the later of two ends', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const { body } = await owner.call<{ id: string }>('POST', '/blocks', {
        name: 'Instagram',
        service: 'instagram',
      });
      const open = async (blockIds: string[], minutes: number) => {
        const id = await ask(owner, blockIds, { minutes });
        await owner.call('POST', `/requests/${id}/open`, { pin: await approve(guardians[0], id) });
        return id;
      };
      const long = await open([x], 60);
      expect((await lockOf(owner)).blocks.map(({ openUntil }) => openUntil !== null)).toEqual([
        true,
        false,
      ]);
      const hour = (await lockOf(owner)).blocks[0].openUntil;
      const short = await open([x, body.id], 15);
      const [first, second] = (await lockOf(owner)).blocks;
      expect(first).toMatchObject({ openUntil: hour, openRequestId: long });
      expect(second).toMatchObject({ openRequestId: short });
      // Each request closes what it opened, and the other one goes on.
      await owner.call('POST', `/requests/${long}/close`);
      expect((await lockOf(owner)).blocks[0]).toMatchObject({ openRequestId: short });
      await owner.call('POST', `/requests/${short}/close`);
      expect((await lockOf(owner)).blocks[0]).toMatchObject({ openRequestId: null });
    });

    it('refuses to ask for what is not on the list', async () => {
      const { owner, x } = await world.locked('Mum');
      for (const blockIds of [[randomUUID()], [x, randomUUID()]]) {
        expect(
          (await owner.call('POST', '/requests', { kind: 'open', blockIds, source: 'web' })).body,
        ).toMatchObject({ code: 'REQUEST_009' });
      }
      const nothing = { kind: 'open', blockIds: [], source: 'web' };
      expect((await owner.call('POST', '/requests', nothing)).status).toBe(400);
    });
  });

  describe('the rules while the guardians hold the keys', () => {
    it('can be tightened and not loosened', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const [mum] = guardians;
      const locked = { status: 423, body: { code: 'LOCK_001' } };
      const change = (id: string, edit: object) => owner.call('PATCH', `/blocks/${id}`, edit);
      expect(await owner.call('DELETE', `/blocks/${x}`)).toMatchObject(locked);
      // What a guardian is asked about has to go on being called what it is.
      expect(await change(x, { name: 'Duolingo' })).toMatchObject(locked);
      expect(
        await owner.call('POST', '/guardians', { name: 'Me again', character: 'zoe' }),
      ).toMatchObject(locked);
      expect(await owner.call('DELETE', `/guardians/${mum.id}`)).toMatchObject(locked);
      expect(await owner.call('DELETE', '/lock')).toMatchObject(locked);

      const { body } = await owner.call<{ id: string }>('POST', '/blocks', {
        name: 'News',
        service: 'custom',
        domains: ['https://www.news.example/front'],
      });
      expect((await change(body.id, { domains: ['news.example', 'a.example'] })).status).toBe(204);
      expect(await change(body.id, { domains: ['a.example'] })).toMatchObject(locked);
      expect((await change(x, { onPhone: true })).status).toBe(204);
      expect(await change(x, { onPhone: false })).toMatchObject(locked);
      expect((await lockOf(owner)).blocks).toMatchObject([
        { name: 'X', onPhone: true },
        { name: 'News', domains: ['news.example', 'a.example'] },
      ]);
    });

    it('can be loosened for a quarter of an hour with a PIN', async () => {
      const { owner, x, guardians } = await world.locked('Mum', 'Nil');
      const [mum, nil] = guardians;
      const allowed = await allowChanges(owner, mum);
      const { lock, now } = await lockOf(owner);
      const left = Date.parse(String(lock.changesUntil)) - Date.parse(String(now));
      expect(Math.round(left / 60_000)).toBe(15);

      expect((await owner.call('DELETE', `/blocks/${x}`)).status).toBe(204);
      await world.settled();
      expect(mum.notes.at(-1)?.title).toBe('Some stopped blocking X');
      expect(nil.notes.map(({ title }) => title)).toEqual([
        'Some wants to change the rules',
        'Some can change the rules',
        'Some stopped blocking X',
      ]);

      // Done early: handing the keys over again ends the window.
      await owner.call('POST', '/blocks', { name: 'X', service: 'x' });
      expect((await owner.call('POST', '/lock/hand-over')).status).toBe(204);
      expect((await lockOf(owner)).lock.changesUntil).toBeNull();
      expect((await owner.call('DELETE', '/lock')).status).toBe(423);

      // For good: the request that opened it cannot open it a second time.
      expect(await owner.call('POST', `/requests/${allowed}/open`, { pin: '0000' })).toMatchObject({
        status: 409,
        body: { code: 'REQUEST_003' },
      });
      expect((await lockOf(owner)).lock.changesUntil).toBeNull();
      expect((await owner.call('DELETE', '/lock')).status).toBe(423);
    });

    it('lock again when the quarter of an hour is over', async () => {
      const { owner, guardians } = await world.locked('Mum');
      await allowChanges(owner, guardians[0]);
      await booted.dataSource.query(
        `UPDATE "lock" SET "changesUntil" = now() WHERE "ownerId" = $1`,
        [owner.id],
      );
      expect((await owner.call('DELETE', '/lock')).status).toBe(423);
      expect((await lockOf(owner)).lock).toMatchObject({ isOn: true, changesUntil: null });
    });

    it('end with the lock, which the guardians hear about', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const [mum] = guardians;
      await allowChanges(owner, mum);
      await ask(owner, [x]);
      expect((await owner.call('DELETE', '/lock')).status).toBe(204);
      await world.settled();
      expect(mum.notes.at(-1)).toMatchObject({
        title: 'Some switched the lock off',
        body: 'Nothing is blocked any more.',
      });
      // The request that waited has nothing left to open.
      await vi.waitFor(async () => expect((await lockOf(owner)).request?.status).toBe('cancelled'));
      expect((await owner.call('DELETE', `/blocks/${x}`)).status).toBe(204);
    });

    it('hear of a guardian who leaves, and keep the lock on without any', async () => {
      const { owner, x, guardians } = await world.locked('Mum', 'Nil');
      const [mum, nil] = guardians;
      const left = await mum.call('DELETE', `/guardian/${mum.id}`);
      expect(left.status).toBe(204);
      expect(left.headers.get('set-cookie')).toContain('Expires=Thu, 01 Jan 1970');
      expect((await mum.call('GET', `/guardian/${mum.id}`)).status).toBe(401);
      await world.settled();
      expect(nil.notes.at(-1)?.title).toBe('Mum gave the key back');

      await nil.call('DELETE', `/guardian/${nil.id}`);
      expect((await lockOf(owner)).lock.isOn).toBe(true);
      expect((await owner.call('DELETE', '/lock')).status).toBe(423);
      // Nobody is there to answer, so a day of silence is the way out.
      const id = await ask(owner, [x]);
      await booted.dataSource.query(`UPDATE "request" SET "aloneAt" = now() WHERE "id" = $1`, [id]);
      expect((await owner.call('POST', `/requests/${id}/open`, {})).status).toBe(204);
    });

    it('keep nothing of a guardian who gives the key back but the name in the story', async () => {
      // No short name: an id or a token that happens to spell it would be a trace.
      const { owner, x, guardians } = await world.locked('Griselda', 'Mum');
      const [griselda] = guardians;
      const email = 'griselda@example.com';
      await griselda.call('PATCH', `/guardian/${griselda.id}`, { email });
      await approve(griselda, await ask(owner, [x]));
      await world.settled();

      expect((await griselda.call('DELETE', `/guardian/${griselda.id}`)).status).toBe(204);
      await world.settled();

      expect(await tracesOf(email, booted)).toEqual([]);
      expect(await tracesOf('Griselda', booted)).toEqual(['activity']);
    });
  });

  describe('the devices that do the blocking', () => {
    const chrome = () => ({
      kind: 'chrome',
      name: 'Chrome on Mac',
      installId: randomUUID(),
      protection: 'on',
      version: '1.0.0',
    });
    type Registered = { id: string; goodbyeToken: string };

    it('tell the guardians when blocking is switched off and on again', async () => {
      const { owner, guardians } = await world.locked('Mum');
      const device = chrome();
      const { body } = await owner.call<Registered>('POST', '/devices', device);
      const again = await owner.call<Registered>('POST', '/devices', device);
      expect(again.body.id).toBe(body.id);
      const report = (protection: string) =>
        owner.call('POST', `/devices/${body.id}/check-in`, { protection, version: '1.0.1' });
      await report('on');
      await world.settled();
      expect(guardians[0].notes).toEqual([]);

      await report('off');
      await report('off');
      expect((await lockOf(owner)).devices).toMatchObject([{ id: body.id, state: 'off' }]);
      await report('on');
      await world.settled();
      expect(guardians[0].notes.map(({ title }) => title)).toEqual([
        'Some switched blocking off',
        'Chrome on Mac is blocking again',
      ]);
    });

    it('say goodbye when uninstalled, with a token that is theirs alone', async () => {
      const { owner, guardians } = await world.locked('Mum');
      const device = chrome();
      const first = await owner.call<Registered>('POST', '/devices', device);
      const { body } = await owner.call<Registered>('POST', '/devices', device);
      const anyone = world.call();
      const goodbye = (token: string) => anyone('POST', '/devices/goodbye', { token });
      // The token of an earlier sign-in, and one nobody was given.
      await goodbye(first.body.goodbyeToken);
      expect((await goodbye('x'.repeat(43))).status).toBe(204);
      expect((await lockOf(owner)).devices).toMatchObject([{ state: 'on' }]);

      await Promise.all([goodbye(body.goodbyeToken), goodbye(body.goodbyeToken)]);
      await world.settled();
      expect((await lockOf(owner)).devices).toMatchObject([{ state: 'gone' }]);
      expect(guardians[0].notes[0]).toMatchObject({
        title: 'Some removed Dopaminita',
        body: 'Nothing is blocked on Chrome on Mac any more.',
      });
      // One that is gone may leave the list without a PIN; a working one may not.
      const other = await owner.call<Registered>('POST', '/devices', chrome());
      expect((await owner.call('DELETE', `/devices/${other.body.id}`)).status).toBe(423);
      expect((await owner.call('DELETE', `/devices/${body.id}`)).status).toBe(204);
      expect((await lockOf(owner)).devices).toHaveLength(1);
    });

    it('are missed after two days of silence, once', async () => {
      const { owner, guardians } = await world.locked('Mum');
      const phone = { ...chrome(), kind: 'iphone', name: 'iPhone' };
      const { body } = await owner.call<Registered>('POST', '/devices', phone);
      const quietFor = (hours: number) =>
        booted.dataSource.query(
          `UPDATE "device" SET "lastSeenAt" = now() - $2 * interval '1 hour' WHERE "id" = $1`,
          [body.id, hours],
        );
      const look = () => booted.app.get(CommandBus).execute(new ReportMissingDevicesCommand());
      await quietFor(47);
      await look();
      expect((await lockOf(owner)).devices).toMatchObject([{ state: 'on' }]);
      await quietFor(49);
      await look();
      await look();
      await world.settled();
      expect((await lockOf(owner)).devices).toMatchObject([{ state: 'quiet' }]);
      expect(guardians[0].notes.map(({ title }) => title)).toEqual(['No news from iPhone']);

      await owner.call('POST', `/devices/${body.id}/check-in`, { protection: 'on' });
      await world.settled();
      expect(guardians[0].notes.at(-1)?.title).toBe('iPhone is blocking again');
    });
  });

  describe('what guardians are told when a notification cannot reach them', () => {
    it('forgets a browser that is gone and writes an email instead', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const [mum] = guardians;
      await mum.call('PATCH', `/guardian/${mum.id}`, { email: 'mum@example.com', locale: 'es' });
      expect((await lockOf(owner)).guardians).toMatchObject([{ reach: 'push' }]);
      // The owner learns that there is an address, not which.
      expect(JSON.stringify(await lockOf(owner))).not.toContain('mum@example.com');

      const { EmailService } = await import('@dopaminita/backend-email');
      const send = vi.spyOn(booted.app.get(EmailService), 'send');
      world.pushStatus = 410;
      await ask(owner, [x]);
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1), 5000);
      const [kind, to, email] = send.mock.calls[0];
      expect([kind, to]).toEqual(['guardian-note', 'mum@example.com']);
      expect(email).toMatchObject({
        locale: 'es',
        subject: 'Some quiere abrir X',
        body: 'Durante 30 minutos. ¿Le das un PIN?',
        link: {
          url: `http://localhost:3000/g/${mum.id}`,
          helper: 'Ábrelo donde aceptaste la llave.',
        },
      });
      expect((await lockOf(owner)).guardians).toMatchObject([{ reach: 'email' }]);
      send.mockRestore();
    });
  });

  describe('strangers', () => {
    it('open none of it without signing in', async () => {
      const anyone = world.call();
      const id = randomUUID();
      for (const [method, path] of [
        ['GET', '/lock'],
        ['GET', '/activity'],
        ['POST', '/blocks'],
        ['DELETE', '/lock'],
        ['POST', `/requests/${id}/open`],
        ['DELETE', `/guardians/${id}`],
        ['GET', `/guardian/${id}`],
        ['GET', '/guardian/not-an-id'],
        ['POST', `/guardian/${id}/requests/${id}/approve`],
      ]) {
        expect((await anyone(method, path, method === 'GET' ? undefined : {})).status, path).toBe(
          401,
        );
      }
    });

    it('cannot touch what is somebody else’s, whether they are an owner or a guardian', async () => {
      const mine = await world.locked('Mum');
      const theirs = await world.locked('Nil');
      const [mum] = mine.guardians;
      const [nil] = theirs.guardians;
      const request = await ask(theirs.owner, [theirs.x]);
      const device = { kind: 'chrome', name: 'Chrome', installId: randomUUID(), protection: 'on' };
      const { body } = await theirs.owner.call<{ id: string }>('POST', '/devices', device);

      const { call } = mine.owner;
      for (const [method, path, sent] of [
        ['PATCH', `/blocks/${theirs.x}`, { name: 'Mine' }],
        ['DELETE', `/blocks/${theirs.x}`],
        ['PATCH', `/guardians/${nil.id}`, { name: 'Mine' }],
        ['DELETE', `/guardians/${nil.id}`],
        ['POST', `/guardians/${nil.id}/invite`],
        ['POST', `/requests/${request}/open`, { pin: '1234' }],
        ['POST', `/requests/${request}/cancel`],
        ['POST', `/requests/${request}/nudge`],
        ['POST', `/requests/${request}/close`],
        ['POST', `/devices/${body.id}/check-in`, { protection: 'off' }],
        ['DELETE', `/devices/${body.id}`],
      ] as [string, string, unknown][]) {
        expect((await call(method, path, sent)).status, `${method} ${path}`).toBe(404);
      }
      // A cookie opens its own guardian's page, and answers that owner's requests.
      expect((await mum.call('GET', `/guardian/${nil.id}`)).status).toBe(401);
      const asMum = `/guardian/${mum.id}/requests/${request}`;
      expect((await mum.call('POST', `${asMum}/approve`)).status).toBe(404);
      expect((await mum.call('POST', `${asMum}/decline`, {})).status).toBe(404);
      expect((await lockOf(theirs.owner)).request).toMatchObject({
        status: 'waiting',
        answers: [],
      });
    });
  });

  describe('coming back to the guardian’s page', () => {
    it('hands the page over to the app on the Home Screen', async () => {
      const { guardians } = await world.locked('Mum');
      const [mum] = guardians;
      const page = await mum.call<{ manifest: string }>('GET', `/guardian/${mum.id}`);
      const address = page.body.manifest.replace('/api/v1', '');
      // A newer Safari asks for it without the page's cookie, as anyone would.
      const anyone = world.call();
      const manifest = await anyone<{ start_url: string; name: string }>('GET', address);
      expect(manifest.status).toBe(200);
      expect(manifest.headers.get('content-type')).toContain('application/manifest+json');
      expect(manifest.headers.get('cache-control')).toBe('private, no-store');
      expect(manifest.body.name).toBe('Some’s key');
      const code = new URL(manifest.body.start_url, 'http://localhost').searchParams.get('from');
      const handed = await anyone('POST', `/guardian/${mum.id}/hand-off`, { code });
      expect(handed.status).toBe(204);
      const app = world.call({ cookie: (handed.headers.get('set-cookie') ?? '').split(';')[0] });
      expect((await app('GET', `/guardian/${mum.id}`)).status).toBe(200);

      const other = await world.locked('Nil');
      const stolen = await anyone('POST', `/guardian/${other.guardians[0].id}/hand-off`, { code });
      expect(stolen.status).toBe(401);
      const forged = await anyone('POST', `/guardian/${mum.id}/hand-off`, { code: `${code}x` });
      expect(forged.status).toBe(401);
    });

    it('gives the manifest to whoever brings its code, and to nobody else', async () => {
      const { owner, guardians } = await world.locked('Mum', 'Nil');
      const [mum, nil] = guardians;
      const addressOf = async ({ call, id }: typeof mum) =>
        (await call<{ manifest: string }>('GET', `/guardian/${id}`)).body.manifest;
      const address = (await addressOf(mum)).replace('/api/v1', '');
      // The page asks every few seconds, and is not given a new one each time.
      expect(await addressOf(mum)).toBe(`/api/v1${address}`);

      const statusOf = async (path: string) => (await world.call()('GET', path)).status;
      const [path] = address.split('?');
      expect(await statusOf(address.replace(mum.id, nil.id))).toBe(401);
      expect(await statusOf(`${address}x`)).toBe(401);
      expect(await statusOf(path)).toBe(400);
      // The cookie alone says who asks, and not that a page handed this out.
      expect((await mum.call('GET', path)).status).toBe(400);

      // A guardian who gave the key back has no page to put anywhere.
      expect((await nil.call('DELETE', `/guardian/${nil.id}`)).status).toBe(204);
      expect(await statusOf(address)).toBe(200);
      expect((await mum.call('DELETE', `/guardian/${mum.id}`)).status).toBe(204);
      expect(await statusOf(address)).toBe(401);
      expect((await lockOf(owner)).guardians).toEqual([]);
    });

    it('mails a new link to the address the guardian left, and says nothing of any other', async () => {
      const { owner, guardians } = await world.locked('Mum', 'Nil');
      const [mum, nil] = guardians;
      await mum.call('PATCH', `/guardian/${mum.id}`, { email: 'mum@example.com' });
      const { EmailService } = await import('@dopaminita/backend-email');
      const send = vi.spyOn(booted.app.get(EmailService), 'send');
      const lost = (guardianId: string) => world.call()('POST', '/invites/lost', { guardianId });
      const answers = await Promise.all([lost(mum.id), lost(nil.id), lost(randomUUID())]);
      expect(answers.map(({ status }) => status)).toEqual([202, 202, 202]);
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1), 5000);
      const [, to, { link }] = send.mock.calls[0];
      expect(to).toBe('mum@example.com');
      // It is for a browser that holds nothing yet.
      expect(link?.helper).toBeUndefined();
      const back = await world.call()('POST', '/invites/accept', {
        token: link?.url.split('#')[1],
        locale: 'en',
      });
      expect(back.body).toEqual({ guardianId: mum.id });
      const cookie = (back.headers.get('set-cookie') ?? '').split(';')[0];
      expect((await world.call({ cookie })('GET', `/guardian/${mum.id}`)).status).toBe(200);
      // The browser set up before is still Mum's.
      expect((await mum.call('GET', `/guardian/${mum.id}`)).status).toBe(200);
      expect((await lockOf(owner)).guardians[0].browsers).toHaveLength(2);
      send.mockRestore();
    });
  });

  describe('deleting the account', () => {
    const password = 'Integration-test-password-1';

    it('needs the password, and takes everything with it once it has it', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const [mum] = guardians;
      await ask(owner, [x]);
      await world.settled();
      mum.notes.length = 0;

      for (const body of [{}, { password: 'not-it' }]) {
        const refused = await owner.call<{ code: string }>('DELETE', '/profile', body);
        expect([refused.status, refused.body.code]).toEqual([400, 'PROFILE_002']);
      }
      expect((await lockOf(owner)).lock.isOn).toBe(true);

      expect((await owner.call('DELETE', '/profile', { password })).status).toBe(204);
      await world.settled();
      expect(mum.notes).toMatchObject([{ title: 'Some deleted their account' }]);
      expect(mum.notes[0].url).toBeUndefined();

      expect((await owner.call('GET', '/lock')).status).toBe(401);
      expect((await mum.call('GET', `/guardian/${mum.id}`)).status).toBe(401);
      for (const table of ['lock', 'block', 'guardian', 'request', 'activity']) {
        const [{ left }] = await booted.dataSource.query(
          `SELECT count(*)::int AS left FROM "${table}" WHERE "ownerId" = $1`,
          [owner.id],
        );
        expect(left, table).toBe(0);
      }
    });

    it('leaves no trace of anybody, in any table or anywhere in Redis', async () => {
      const { owner, x, guardians } = await world.locked('Bruna');
      const [bruna] = guardians;
      await bruna.call('PATCH', `/guardian/${bruna.id}`, { email: 'bruna@example.com' });
      const id = await ask(owner, [x], { reason: 'One single recipe' });
      await owner.call('POST', `/requests/${id}/open`, { pin: await approve(bruna, id) });
      const { email } = (await owner.call<{ email: string }>('GET', '/profile')).body;
      await world.settled();
      // What could not be delivered is kept, to be looked into.
      await booted.dataSource.query(
        `INSERT INTO "outbox_message" ("eventName", "payload", "reason", "status")
         VALUES ('GuardianChangedDomainEvent', $1, 'it never arrived', 'failed')`,
        [{ ownerId: owner.id, name: 'Bruna' }],
      );
      const told = [email, 'Bruna', 'bruna@example.com', 'One single recipe'];
      for (const text of told) expect(await tracesOf(text, booted), text).not.toEqual([]);

      await owner.call('DELETE', '/profile', { password });
      await world.settled();

      for (const text of told) expect(await tracesOf(text, booted), text).toEqual([]);
      // Its number stays, which is how its devices know that they may open.
      const number = await tracesOf(owner.id, booted);
      expect(number.filter((place) => !place.startsWith('bull:notes:de:'))).toEqual(['farewell']);
    });

    it('leaves what is owed to everybody else where it is', async () => {
      const { owner } = await world.locked('Mum');
      const other = await world.owner();
      await booted.dataSource.query(
        `INSERT INTO "outbox_message" ("eventName", "payload", "reason", "status")
         VALUES ('GuardianChangedDomainEvent', $1, 'it never arrived', 'failed')`,
        [{ ownerId: other.id, name: 'Nil' }],
      );

      await owner.call('DELETE', '/profile', { password });
      await world.settled();

      expect(await tracesOf(other.id, booted)).toContain('outbox_message');
    });

    it('tells the devices, where nobody can sign in to it any more', async () => {
      const { owner } = await world.locked('Mum');
      const leftAt = async (id: string) =>
        (await world.call()<{ leftAt: string | null }>('GET', `/farewells/${id}`)).body.leftAt;
      expect(await leftAt(owner.id)).toBeNull();

      await owner.call('DELETE', '/profile', { password });
      await world.settled();
      const left = Date.parse(String(await leftAt(owner.id)));
      expect(Math.abs(Date.now() - left)).toBeLessThan(60_000);

      // Not knowing an account is not knowing that it was deleted.
      expect(await leftAt(randomUUID())).toBeNull();
      expect((await world.call()('GET', '/farewells/somebody')).status).toBe(400);
    });

    it('writes to a guardian who allowed no notifications', async () => {
      const owner = await world.owner();
      const mum = await world.guardian(owner, 'Mum', { locale: 'es', push: false });
      await mum.call('PATCH', `/guardian/${mum.id}`, { email: 'mum@example.com' });
      const { EmailService } = await import('@dopaminita/backend-email');
      const send = vi.spyOn(booted.app.get(EmailService), 'send');
      await owner.call('DELETE', '/profile', { password });
      await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1), 5000);
      const [, to, email] = send.mock.calls[0];
      expect(to).toBe('mum@example.com');
      expect(email.heading).toBe('Some ha eliminado su cuenta');
      expect(email.link).toBeUndefined();
      send.mockRestore();
    });
  });

  describe('while Redis, which carries what guardians are told, does not answer', () => {
    it('answers the owner all the same, and tells the guardians once it does', async () => {
      const asking = await world.locked('Mum');
      const leaving = await world.locked('Nil');
      const [mum] = asking.guardians;
      const [nil] = leaving.guardians;

      const thaw = await booted.freezeRedis();
      try {
        const id = await ask(asking.owner, [asking.x]);
        expect((await pageOf(mum)).request?.id).toBe(id);
        const pin = await approve(mum, id);
        const opened = await asking.owner.call('POST', `/requests/${id}/open`, { pin });
        expect(opened.status).toBe(204);

        const left = await leaving.owner.call('DELETE', '/profile', {
          password: 'Integration-test-password-1',
        });
        expect(left.status).toBe(204);
        expect([...mum.notes, ...nil.notes]).toEqual([]);
      } finally {
        await thaw();
      }

      await world.settled();
      expect(mum.notes.map(({ title }) => title)).toEqual(['Some wants to open X']);
      expect(nil.notes.map(({ title }) => title)).toEqual(['Some deleted their account']);
    });
  });

  describe('the activity list', () => {
    it('tells the story in order, a page at a time', async () => {
      const { owner, x, guardians } = await world.locked('Mum');
      const [mum] = guardians;
      const id = await ask(owner, [x], { reason: 'News' });
      await owner.call('POST', `/requests/${id}/open`, { pin: await approve(mum, id) });
      await owner.call('POST', `/requests/${id}/close`);
      await world.settled();

      type Page = { items: { id: string; type: string; data: object }[]; before: string | null };
      const first = (await owner.call<Page>('GET', '/activity?limit=3')).body;
      const rest = (await owner.call<Page>('GET', `/activity?limit=50&before=${first.before}`))
        .body;
      expect([...first.items, ...rest.items].map(({ type }) => type)).toEqual([
        'request.closed',
        'request.opened',
        'request.approved',
        'request.created',
        'lock.on',
        'guardian.joined',
        'guardian.invited',
        'block.added',
      ]);
      expect(rest.before).toBeNull();
      expect(first.items[1].data).toEqual({
        requestId: id,
        kind: 'open',
        blocks: ['X'],
        minutes: 30,
        reason: 'News',
        guardian: 'Mum',
        character: 'nil',
      });
      expect((await pageOf(mum)).activity).toHaveLength(8);
      // Somebody else's line is no place to start from.
      const stranger = await world.owner();
      const { body } = await stranger.call<Page>('GET', `/activity?before=${first.before}`);
      expect(body.items).toEqual([]);
    });
  });
});
