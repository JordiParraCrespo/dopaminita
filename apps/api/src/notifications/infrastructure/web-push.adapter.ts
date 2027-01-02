import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateRequestDetails } from 'web-push';
import type { PushTarget } from '../../guardians/domain/guardian-device.types';
import type { PushOutcome, PushSenderPort } from '../application/push-sender.port';
import type { Note } from '../domain/note.types';

/** A phone that is off gets it when it is back, if that is within a day. */
const TTL_SECONDS = 24 * 60 * 60;
const TIMEOUT_MS = 10_000;

@Injectable()
export class WebPushAdapter implements PushSenderPort {
  private readonly logger = new Logger(WebPushAdapter.name);

  constructor(private readonly config: ConfigService) {}

  async send({ endpoint, p256dh, auth }: PushTarget, note: Note): Promise<PushOutcome> {
    const publicKey = this.config.get<string>('push.publicKey');
    const privateKey = this.config.get<string>('push.privateKey');
    // Without keys no browser was ever asked, except before they were taken away.
    if (!publicKey || !privateKey) return 'gone';
    try {
      const { method, headers, body } = generateRequestDetails(
        { endpoint, keys: { p256dh, auth } },
        JSON.stringify(note),
        {
          vapidDetails: { subject: this.subject, publicKey, privateKey },
          TTL: TTL_SECONDS,
          urgency: 'high',
          topic: topicOf(note.tag),
        },
      );
      const response = await fetch(endpoint, {
        method,
        headers: headers as Record<string, string>,
        body: new Uint8Array(body),
        // The address came from a browser: it may not send us anywhere else.
        redirect: 'error',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.ok) return 'sent';
      if (response.status === 404 || response.status === 410) return 'gone';
      this.logger.warn(`${new URL(endpoint).host} refused a notification: ${response.status}`);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Could not send a notification: ${reason}`);
    }
    return 'failed';
  }

  private get subject(): string {
    return this.config.get<string>('push.subject') ?? this.config.getOrThrow('app.frontendUrl');
  }
}

/** The push service keeps one undelivered message per topic, and a topic is 32 characters. */
function topicOf(tag: string): string {
  return createHash('sha256').update(tag).digest('base64url').slice(0, 32);
}
