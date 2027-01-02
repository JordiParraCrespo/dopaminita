import { createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { KeyedHashPort } from './keyed-hash.port';

@Injectable()
export class KeyedHashAdapter implements KeyedHashPort {
  constructor(private readonly config: ConfigService) {}

  digest(purpose: string, value: string): string {
    return this.hmac(purpose, value).toString('hex');
  }

  sign(purpose: string, value: string, expiresAt: Date): string {
    const body = Buffer.from(JSON.stringify([value, expiresAt.getTime()])).toString('base64url');
    return `${body}.${this.hmac(purpose, body).toString('base64url')}`;
  }

  verify(purpose: string, signed: string, now: Date): string | null {
    const [body, signature, ...rest] = signed.split('.');
    if (!body || !signature || rest.length) return null;
    const expected = this.hmac(purpose, body);
    const given = Buffer.from(signature, 'base64url');
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    const [value, until] = JSON.parse(Buffer.from(body, 'base64url').toString()) as [
      string,
      number,
    ];
    return until > now.getTime() ? value : null;
  }

  private hmac(purpose: string, value: string): Buffer {
    const secret = this.config.getOrThrow<string>('app.betterAuthSecret');
    return createHmac('sha256', secret).update(`${purpose}\0${value}`).digest();
  }
}
