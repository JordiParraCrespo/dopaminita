import { createDecipheriv, createECDH, createHmac, randomBytes } from 'node:crypto';

export interface ReceivedNote {
  title: string;
  body: string;
  url?: string;
  tag: string;
}

const hmac = (key: Buffer, ...data: (Buffer | string)[]) =>
  createHmac('sha256', key)
    .update(Buffer.concat(data.map((part) => Buffer.from(part as string))))
    .digest();

/**
 * The browser's half of a web push subscription (RFC 8291): it makes the keys
 * and reads what was encrypted for them. Written from the RFC rather than from
 * the library that sends, so a mistake in one does not hide in the other.
 */
export class PushBrowser {
  private readonly keys = createECDH('prime256v1');
  private readonly auth = randomBytes(16);
  readonly endpoint: string;

  constructor(name: string) {
    this.keys.generateKeys();
    this.endpoint = `https://fcm.googleapis.com/fcm/send/${name}`;
  }

  get subscription() {
    return {
      endpoint: this.endpoint,
      keys: {
        p256dh: this.keys.getPublicKey('base64url'),
        auth: this.auth.toString('base64url'),
      },
    };
  }

  read(body: Uint8Array): ReceivedNote {
    const message = Buffer.from(body);
    const salt = message.subarray(0, 16);
    const keyLength = message[20];
    const sender = message.subarray(21, 21 + keyLength);
    const sealed = message.subarray(21 + keyLength);
    const secret = this.keys.computeSecret(sender);
    const input = hmac(
      hmac(this.auth, secret),
      'WebPush: info\0',
      this.keys.getPublicKey(),
      sender,
      '\x01',
    );
    const key = hmac(salt, input);
    const contentKey = hmac(key, 'Content-Encoding: aes128gcm\0\x01').subarray(0, 16);
    const nonce = hmac(key, 'Content-Encoding: nonce\0\x01').subarray(0, 12);
    const decipher = createDecipheriv('aes-128-gcm', contentKey, nonce);
    decipher.setAuthTag(sealed.subarray(-16));
    const padded = Buffer.concat([decipher.update(sealed.subarray(0, -16)), decipher.final()]);
    return JSON.parse(padded.subarray(0, padded.lastIndexOf(2)).toString());
  }
}
