import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { pinoHttp } from 'pino-http';
import { AllExceptionsFilter } from '../filters/all-exceptions.filter';
import { resolveCorrelationId } from '../logging/correlation-id';
import { buildPinoHttpOptions, type LoggingOptions } from '../logging/pino-http-options';
import { RequestContextService } from '../services/request-context.service';

/** `next` is Better Auth's handler, whose promise nothing else waits for. */
export type AuthRouteMiddleware = (req: unknown, res: unknown, next: () => unknown) => void;

/**
 * What Nest does for every other route, for Better Auth's: a line in the
 * request log, and an answer when the handler fails. For the `middleware`
 * option of `@thallesp/nestjs-better-auth`'s `AuthModule.forRoot`.
 *
 * Better Auth mounts its handler directly onto the HTTP adapter while modules
 * are being configured, before Nest binds anything registered through
 * `MiddlewareConsumer`, and the handler never calls `next()` for its own
 * routes. The `nestjs-pino` logger and the exception filter therefore never
 * see `/api/auth/*`, whatever the import order. This option is the only path
 * those requests all cross.
 *
 * - The log has the same hardened options as the main request logger, so
 *   sign-in bodies, session cookies, and OAuth callback query strings stay out
 *   of it.
 * - Better Auth answers what goes wrong inside an endpoint. What fails before
 *   one is reached (its rate limit cannot read a database that is away) rejects
 *   the handler's promise, and unheard that ends the process.
 */
export function createAuthRouteMiddleware(options: LoggingOptions = {}): AuthRouteMiddleware {
  const log = pinoHttp(buildPinoHttpOptions(options));
  const filter = new AllExceptionsFilter();
  return (req, res, next) =>
    log(req as Parameters<typeof log>[0], res as Parameters<typeof log>[1], async () => {
      try {
        await next();
      } catch (error) {
        const correlationId = resolveCorrelationId(
          req as Parameters<typeof resolveCorrelationId>[0],
        );
        RequestContextService.run({ correlationId }, () =>
          filter.catch(error, new ExecutionContextHost([req, res])),
        );
      }
    });
}
