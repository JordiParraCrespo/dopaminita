/**
 * Better Auth mounted as `AppModule` mounts it, over a database that is away.
 * Its handler gives up before it has an answer, and what that does is up to the
 * library in between and the middleware around it, each correct on its own.
 */
import { createAuthRouteMiddleware } from '@dopaminita/backend-core';
import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthModule } from '@thallesp/nestjs-better-auth';
import { betterAuth } from 'better-auth';
import { Pool } from 'pg';
import { afterEach, expect, it, vi } from 'vitest';
import { withAuthClientIp } from '../infrastructure/auth-client-ip.util';

let app: INestApplication | undefined;

afterEach(async () => {
  await app?.close();
  vi.restoreAllMocks();
});

it.each([
  ['reading the session', 'GET', '/get-session'],
  ['signing in', 'POST', '/sign-in/email'],
])('answers %s with an error while the database is away', async (_what, method, path) => {
  const logged = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  const auth = betterAuth({
    baseURL: 'http://localhost:3001',
    basePath: '/api/auth',
    secret: 'a-secret-that-is-only-for-this-spec',
    // Nothing listens there.
    database: new Pool({ host: '127.0.0.1', port: 1 }),
    emailAndPassword: { enabled: true },
    rateLimit: { enabled: true, storage: 'database' },
    logger: { disabled: true },
  });
  const moduleRef = await Test.createTestingModule({
    imports: [
      AuthModule.forRoot({
        auth,
        disableGlobalAuthGuard: true,
        middleware: withAuthClientIp(createAuthRouteMiddleware()),
      }),
    ],
  }).compile();
  app = moduleRef.createNestApplication({ bodyParser: false, logger: false });
  await app.listen(0, '127.0.0.1');

  const response = await fetch(`${await app.getUrl()}/api/auth${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body:
      method === 'POST'
        ? JSON.stringify({ email: 'ada@example.com', password: 'a-password' })
        : null,
  });

  expect(response.status).toBe(500);
  expect(response.headers.get('content-type')).toContain('application/problem+json');
  expect(logged).toHaveBeenCalledExactlyOnceWith(
    expect.stringContaining(`500 on /api/auth${path}`),
    expect.stringContaining('ECONNREFUSED'),
  );
});
