import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasShareSheet, shareText } from './share';
import { whatsappLink } from './whatsapp';

const give = (share: unknown) => Object.assign(navigator, { share });
afterEach(() => give(undefined));

describe('the share sheet', () => {
  it('is only offered where there is one', () => {
    expect(hasShareSheet()).toBe(false);
    give(vi.fn());
    expect(hasShareSheet()).toBe(true);
  });

  it('hands the text over', async () => {
    const share = vi.fn(async () => {});
    give(share);
    await shareText('hold my key');
    expect(share).toHaveBeenCalledWith({ text: 'hold my key' });
  });

  it('takes closing it for an answer, and nothing else', async () => {
    give(vi.fn(async () => Promise.reject(new DOMException('closed', 'AbortError'))));
    await expect(shareText('x')).resolves.toBeUndefined();

    give(vi.fn(async () => Promise.reject(new DOMException('no', 'NotAllowedError'))));
    await expect(shareText('x')).rejects.toThrow('no');
  });
});

it('writes a WhatsApp message that keeps its link, accents and line breaks', () => {
  const text = '¿Me das un PIN?\nhttps://example.com/g/1?from=a&b=c#d';
  const link = new URL(whatsappLink(text));
  expect(link.origin).toBe('https://wa.me');
  expect(link.searchParams.get('text')).toBe(text);
});
