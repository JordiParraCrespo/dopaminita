/**
 * What Better Auth's handler does not answer itself is answered here, over a
 * real socket: a promise it drops would end the process.
 */
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Logger } from '@nestjs/common';
import { ExpressAdapter } from '@nestjs/platform-express';
import type { Request, Response } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAuthRouteMiddleware } from '../auth-route.middleware';

describe("Better Auth's routes", () => {
  const servers: Server[] = [];
  const unheard = vi.fn();
  const logged = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

  beforeEach(() => {
    process.on('unhandledRejection', unheard);
  });

  afterEach(async () => {
    for (const server of servers.splice(0)) server.close();
    // A rejection nobody hears is only reported once the queue has run dry.
    await new Promise((resolve) => setImmediate(resolve));
    process.off('unhandledRejection', unheard);
    expect(unheard).not.toHaveBeenCalled();
    vi.clearAllMocks();
  });

  /** An app whose one route is `handler`, mounted as the library mounts Better Auth's. */
  async function serve(handler: (req: Request, res: Response) => unknown): Promise<string> {
    const app = new ExpressAdapter().getInstance();
    const middleware = createAuthRouteMiddleware();
    app.use((req: Request, res: Response) => middleware(req, res, () => handler(req, res)));
    const server = createServer(app).listen(0, '127.0.0.1');
    servers.push(server);
    await new Promise((resolve) => server.once('listening', resolve));
    return `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/auth/get-session?t=1`;
  }

  it('leaves an answer as the handler gave it', async () => {
    const url = await serve(async (_req, res) => {
      res.status(401).json({ code: 'UNAUTHORIZED' });
    });

    const response = await fetch(url);

    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ code: 'UNAUTHORIZED' });
    expect(logged).not.toHaveBeenCalled();
  });

  it.each([
    ['rejects', () => Promise.reject(new Error('connect ECONNREFUSED 10.0.0.7:5432'))],
    [
      'throws',
      () => {
        throw new Error('connect ECONNREFUSED 10.0.0.7:5432');
      },
    ],
  ])('answers with a problem document when the handler %s', async (_how, handler) => {
    const url = await serve(handler);

    const response = await fetch(url, { headers: { 'x-correlation-id': 'request-1' } });

    expect(response.status).toBe(500);
    expect(response.headers.get('content-type')).toContain('application/problem+json');
    const problem = await response.json();
    expect(problem).toMatchObject({
      status: 500,
      instance: '/api/auth/get-session?t=1',
      correlationId: 'request-1',
    });
    // Where the database lives is for the log alone.
    expect(JSON.stringify(problem)).not.toContain('10.0.0.7');
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      '500 on /api/auth/get-session [request-1]',
      expect.stringContaining('10.0.0.7'),
    );
  });

  it('cuts an answer the handler had begun when it failed', async () => {
    const url = await serve(async (_req, res) => {
      res.writeHead(200, { 'content-type': 'application/json' });
      res.write('{"user":');
      throw new Error('gone half way');
    });

    await expect(fetch(url).then((response) => response.text())).rejects.toThrow();
  });

  it('goes on after a failure: the next request is answered', async () => {
    let isAway = true;
    const url = await serve(async (_req, res) => {
      if (isAway) throw new Error('the database is away');
      res.json({ ok: true });
    });

    expect((await fetch(url)).status).toBe(500);
    isAway = false;

    expect(await (await fetch(url)).json()).toEqual({ ok: true });
  });

  it('has nobody to answer when the client left first, and lives', async () => {
    const leaving = new AbortController();
    let fail = (_error: Error) => {};
    const failing = new Promise((_resolve, reject) => {
      fail = reject;
    });
    const url = await serve(async (_req, res) => {
      res.once('close', () => fail(new Error('too late')));
      leaving.abort();
      await failing;
    });

    await expect(fetch(url, { signal: leaving.signal })).rejects.toThrow();
    await expect(failing).rejects.toThrow('too late');
  });
});
