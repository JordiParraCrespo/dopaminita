import '@dopaminita/env/load';
import { QuietBootLogger, SanitizePipe } from '@dopaminita/backend-core';
import { VersioningType } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { ZodValidationPipe } from 'nestjs-zod';
import { migrate } from './database/migrate';
import {
  exitWhenShutdownStalls,
  SHUTDOWN_SIGNALS,
} from './health/infrastructure/shutdown-deadline.util';
import { createOpenApiDocument } from './openapi-document';

async function bootstrap() {
  // Better Auth compares the tables with its own as soon as `AppModule` is
  // imported, and holds on to what it saw: on a database that is still to be
  // migrated, every sign-in would fail until the next restart.
  await migrate();
  const { AppModule } = await import('./app.module.js');

  // `bodyParser: false` is required by `@thallesp/nestjs-better-auth` so that
  // Better Auth can read the raw request body. The module re-registers the
  // JSON / urlencoded parsers for the rest of the controllers.
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
    // What `HttpDrainAdapter` does not wait for on a stop is cut, or an open
    // event stream would hold the stop for ever.
    forceCloseConnections: true,
  });
  const configService = app.get(ConfigService);
  const logger = app.get(Logger);

  app.useLogger(new QuietBootLogger(logger));

  // Exits rather than signalling itself again: as a container's first process
  // it has no default handler to end it.
  app.enableShutdownHooks(SHUTDOWN_SIGNALS, { useProcessExit: true });
  exitWhenShutdownStalls((deadlineMs) =>
    logger.warn({ message: 'Shutdown did not finish in time; exiting', deadlineMs }),
  );

  // Trust the configured number of reverse-proxy hops so `req.ip` is the real
  // client (the throttler keys on it, and API-token IP allowlists and audit
  // logs record it). 0 means no proxy — leave `trust proxy` off so a direct
  // client cannot spoof `X-Forwarded-For`.
  const trustProxy = configService.get<number>('app.trustProxy') ?? 0;
  if (trustProxy > 0) app.set('trust proxy', trustProxy);

  // HTTPS for this address alone: whether everything below it has it too is not
  // for one app to promise.
  app.use(helmet({ strictTransportSecurity: { includeSubDomains: false } }));
  app.enableCors({
    origin: [configService.getOrThrow<string>('app.frontendUrl')],
    credentials: true,
  });

  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
  app.useGlobalPipes(new SanitizePipe(), new ZodValidationPipe());

  // Swagger UI maps the entire API surface; don't serve it in production, where
  // it is only an aid to an attacker. The OpenAPI JSON for the generated client
  // is emitted at build time by `generate-openapi.ts`, not from this route.
  if (configService.get<string>('app.nodeEnv') !== 'production') {
    const document = createOpenApiDocument(app);
    SwaggerModule.setup('api/docs', app, document);
  }

  const port = configService.get('app.port');
  await app.listen(port);
}

bootstrap();
