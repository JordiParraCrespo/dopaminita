import { randomUUID } from 'node:crypto';
import { type BootedApp, signUp } from './booted-app';
import { PushBrowser, type ReceivedNote } from './push-browser';

/** What an endpoint answered: the status and the body, if it had one. */
export interface Answer<Body = Record<string, unknown>> {
  status: number;
  body: Body;
  headers: Headers;
}

export type Call = <Body = Record<string, never>>(
  method: string,
  path: string,
  body?: unknown,
) => Promise<Answer<Body>>;

export interface Guardian {
  id: string;
  name: string;
  /** Calls the API as this guardian's browser, with its cookie. */
  call: Call;
  /** What its notifications said, oldest first. */
  notes: ReceivedNote[];
  cookie: string;
}

export interface Owner {
  id: string;
  call: Call;
}

/** A person with guardians, set up through the API as the apps do it. */
export class LockWorld {
  private readonly browsers = new Map<string, { browser: PushBrowser; notes: ReceivedNote[] }>();
  /** What the push service answers; a test changes it to have it fail. */
  pushStatus = 201;
  private readonly realFetch = globalThis.fetch;

  constructor(private readonly booted: BootedApp) {
    globalThis.fetch = async (input, init) => {
      const url = String(input);
      const target = this.browsers.get(url);
      if (!target) return this.realFetch(input, init);
      if (this.pushStatus < 300) target.notes.push(target.browser.read(init?.body as Uint8Array));
      return new Response(null, { status: this.pushStatus });
    };
  }

  restore(): void {
    globalThis.fetch = this.realFetch;
  }

  call(headers: Record<string, string> = {}): Call {
    return async <Body>(method: string, path: string, body?: unknown): Promise<Answer<Body>> => {
      const response = await this.realFetch(`${this.booted.baseUrl}/api/v1${path}`, {
        method,
        headers: { ...headers, ...(body !== undefined && { 'content-type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await response.text();
      const parsed = (text ? JSON.parse(text) : {}) as Body;
      return { status: response.status, body: parsed, headers: response.headers };
    };
  }

  async owner(): Promise<Owner> {
    const { id, token } = await signUp(this.booted.baseUrl, 'owner');
    return { id, call: this.call({ authorization: `Bearer ${token}` }) };
  }

  /** Invites someone, accepts for them and opens their page; `push` also allows notifications. */
  async guardian(
    owner: Owner,
    name: string,
    { locale = 'en', push = true }: { locale?: 'en' | 'es'; push?: boolean } = {},
  ): Promise<Guardian> {
    const invite = await owner.call<{ id: string; url: string }>('POST', '/guardians', {
      name,
      character: 'nil',
      locale,
    });
    const token = invite.body.url.split('#')[1];
    const accepted = await this.call()('POST', '/invites/accept', { token, locale });
    const cookie = (accepted.headers.get('set-cookie') ?? '').split(';')[0];
    const call = this.call({ cookie });
    const notes: ReceivedNote[] = [];
    const { id } = invite.body;
    await call('GET', `/guardian/${id}`);
    if (push) {
      const browser = new PushBrowser(randomUUID());
      this.browsers.set(browser.endpoint, { browser, notes });
      await call('PUT', `/guardian/${id}/push`, browser.subscription);
    }
    return { id, name, call, notes, cookie };
  }

  /** An owner with X blocked and the keys handed to `names`. */
  async locked(...names: string[]): Promise<{ owner: Owner; x: string; guardians: Guardian[] }> {
    const owner = await this.owner();
    const block = await owner.call<{ id: string }>('POST', '/blocks', { name: 'X', service: 'x' });
    const guardians: Guardian[] = [];
    for (const name of names) guardians.push(await this.guardian(owner, name));
    const { status } = await owner.call('POST', '/lock/hand-over');
    if (status !== 204) throw new Error(`The keys were not handed over: ${status}`);
    await this.settled();
    for (const { notes } of guardians) notes.length = 0;
    return { owner, x: block.body.id, guardians };
  }

  /** Waits for the events to be told and their notes to be delivered. */
  async settled(): Promise<void> {
    const { getQueueToken } = await import('@nestjs/bullmq');
    const queue = this.booted.app.get(getQueueToken('notes'));
    for (;;) {
      const [{ pending }] = await this.booted.dataSource.query(
        `SELECT count(*)::int AS pending FROM "outbox_message" WHERE "status" = 'pending'`,
      );
      const counts = await queue.getJobCounts('waiting', 'active', 'prioritized');
      const left = pending + counts.waiting + counts.active + counts.prioritized;
      if (!left) return;
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }
}
